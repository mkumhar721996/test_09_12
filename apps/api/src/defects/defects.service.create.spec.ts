import {
  BadRequestException,
  ForbiddenException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { AuthUser } from '../auth/auth-user';
import { MB } from '../attachments/attachment-rules';
import { AttachmentsService } from '../attachments/attachments.service';
import { InMemoryAttachmentsRepository } from '../attachments/in-memory-attachments.repository';
import { CreateDefectInput } from './defect.types';
import { DefectsService } from './defects.service';
import { InMemoryDefectRepository } from './in-memory-defect.repository';
import { InMemoryProjectsDirectory } from './in-memory-projects-directory';

const member: AuthUser = { sub: 'priya', tenantId: 't1', roles: ['Reporter'], name: 'Priya Kowalski' };
const valid: CreateDefectInput = {
  title: 'Cart total wrong',
  description: 'The total ignores the discount.',
  projectId: 'checkout',
  component: 'Cart',
  clientRequestId: 'req-1',
};

const file = (name: string, size = 10): Express.Multer.File =>
  ({ originalname: name, mimetype: 'text/plain', buffer: Buffer.alloc(size, 1) }) as Express.Multer.File;

describe('DefectsService create', () => {
  let repo: InMemoryDefectRepository;
  let attachmentsRepo: InMemoryAttachmentsRepository;
  let service: DefectsService;

  beforeEach(() => {
    repo = new InMemoryDefectRepository();
    attachmentsRepo = new InMemoryAttachmentsRepository();
    const directory = new InMemoryProjectsDirectory([
      { id: 'checkout', name: 'Checkout web', components: ['Cart', 'Payment form'], members: ['priya'] },
      { id: 'pay', name: 'Payments', components: ['Ledger'], members: ['someone'] },
      { id: 'wh', name: 'Warehouse portal', components: [], members: ['priya'] },
    ]);
    service = new DefectsService(repo, directory, new AttachmentsService(attachmentsRepo));
  });

  it('AC1/AC4/AC6/AC7: a member logs without files; reporter is the signed-in user; no ratings', async () => {
    const { defect, created } = await service.create(member, valid, []);
    expect(created).toBe(true);
    expect(defect).toMatchObject({
      title: 'Cart total wrong',
      project: 'Checkout web',
      component: 'Cart',
      version: 1,
      reporter: 'Priya Kowalski',
      severity: null,
      priority: null,
    });
    expect(defect.displayId).toMatch(/^DEF-\d+$/);
    expect(await service.get(defect.id)).toMatchObject({ id: defect.id });
  });

  it('AC2: a non-member is refused and nothing is logged', async () => {
    await expect(service.create(member, { ...valid, projectId: 'pay', component: 'Ledger' }, [])).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    await expect(service.create(member, { ...valid, projectId: 'nope' }, [])).rejects.toBeInstanceOf(ForbiddenException);
    expect(await repo.list()).toHaveLength(0);
  });

  it.each(['title', 'description', 'projectId', 'component'] as const)('AC3: blank %s is refused', async (key) => {
    await expect(service.create(member, { ...valid, [key]: '  ' }, [])).rejects.toBeInstanceOf(BadRequestException);
    expect(await repo.list()).toHaveLength(0);
  });

  it('AC5: a component outside the project is refused', async () => {
    await expect(service.create(member, { ...valid, component: 'Ledger' }, [])).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(await repo.list()).toHaveLength(0);
  });

  it('AC13: a project with no components blocks logging', async () => {
    await expect(service.create(member, { ...valid, projectId: 'wh', component: 'X' }, [])).rejects.toBeInstanceOf(
      UnprocessableEntityException,
    );
    expect(await repo.list()).toHaveLength(0);
  });

  it('AC8: an oversize file is refused by name and nothing is stored or logged', async () => {
    const err = await service.create(member, valid, [file('big.pdf', 10 * MB + 1)]).catch((e) => e);
    expect(err).toBeInstanceOf(UnprocessableEntityException);
    expect(err.getResponse()).toMatchObject({ code: 'attachment_failed', files: [{ fileName: 'big.pdf' }] });
    expect(await repo.list()).toHaveLength(0);
  });

  it('AC14: six files are refused', async () => {
    const files = ['a', 'b', 'c', 'd', 'e', 'f'].map((n) => file(`${n}.txt`));
    await expect(service.create(member, valid, files)).rejects.toBeInstanceOf(UnprocessableEntityException);
    expect(await repo.list()).toHaveLength(0);
  });

  it('AC17: an executable is refused', async () => {
    await expect(service.create(member, valid, [file('x.exe')])).rejects.toBeInstanceOf(UnprocessableEntityException);
  });

  it('stores attached files on the defect', async () => {
    const { defect } = await service.create(member, valid, [file('a.txt'), file('b.docx')]);
    expect(defect.attachments.map((a) => a.fileName)).toEqual(['a.txt', 'b.docx']);
    expect(await attachmentsRepo.list('t1', defect.id)).toHaveLength(2);
  });

  it('a storage failure removes stored rows, names every file and logs nothing', async () => {
    jest.spyOn(attachmentsRepo, 'insertMany').mockRejectedValue(new Error('db down'));
    const removeAll = jest.spyOn(attachmentsRepo, 'removeAllForDefect');
    const err = await service.create(member, valid, [file('a.txt'), file('b.txt')]).catch((e) => e);
    expect(err).toBeInstanceOf(UnprocessableEntityException);
    expect(err.getResponse().files.map((f: { fileName: string }) => f.fileName)).toEqual(['a.txt', 'b.txt']);
    expect(removeAll).toHaveBeenCalled();
    expect(await repo.list()).toHaveLength(0);
  });

  it('AC10: the same request id after a refused upload logs the defect', async () => {
    await expect(service.create(member, valid, [file('x.exe')])).rejects.toBeInstanceOf(UnprocessableEntityException);
    const { created } = await service.create(member, valid, [file('ok.txt')]);
    expect(created).toBe(true);
    expect(await repo.list()).toHaveLength(1);
  });

  it('a double submit returns the same defect', async () => {
    const a = await service.create(member, valid, []);
    const b = await service.create(member, valid, []);
    expect(b.created).toBe(false);
    expect(b.defect.id).toBe(a.defect.id);
    expect(await repo.list()).toHaveLength(1);
  });

  it('concurrent submits log one defect and leave no orphan files', async () => {
    const [a, b] = await Promise.all([
      service.create(member, valid, [file('a.txt')]),
      service.create(member, valid, [file('a.txt')]),
    ]);
    expect(a.defect.id).toBe(b.defect.id);
    expect(await repo.list()).toHaveLength(1);
    expect(await attachmentsRepo.list('t1', a.defect.id)).toHaveLength(1);
  });

  it('AC11: list is newest first and only member projects', async () => {
    await service.create(member, valid, []);
    await service.create(member, { ...valid, title: 'Second', clientRequestId: 'req-2' }, []);
    const other: AuthUser = { sub: 'someone', tenantId: 't1', roles: ['Reporter'] };
    await service.create(other, { ...valid, projectId: 'pay', component: 'Ledger', clientRequestId: 'r3' }, []);
    const list = await service.list(member);
    expect(list.map((d) => d.title)).toEqual(['Second', 'Cart total wrong']);
  });

  it('logOptions lists every project, components only for member projects', async () => {
    const options = await service.logOptions(member);
    expect(options.reporter).toBe('Priya Kowalski');
    expect(options.projects).toEqual([
      { id: 'checkout', name: 'Checkout web', member: true, components: ['Cart', 'Payment form'] },
      { id: 'pay', name: 'Payments', member: false, components: [] },
      { id: 'wh', name: 'Warehouse portal', member: true, components: [] },
    ]);
  });
});
