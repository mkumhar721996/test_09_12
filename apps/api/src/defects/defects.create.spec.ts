import {
  BadRequestException,
  ForbiddenException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { AuthUser } from '../auth/auth-user';
import { MB } from '../attachments/attachment-rules';
import { AttachmentsRepository } from '../attachments/attachments.repository';
import { AttachmentsService } from '../attachments/attachments.service';
import { InMemoryAttachmentsRepository } from '../attachments/in-memory-attachments.repository';
import { CreateDefectInput } from './defect.types';
import { DefectsService } from './defects.service';
import { InMemoryDefectRepository } from './in-memory-defect.repository';
import { InMemoryProjectsDirectory } from './in-memory-projects-directory';

const member: AuthUser = { sub: 'u1', name: 'Priya Kowalski', tenantId: 't1', roles: ['Reporter'] };

const directory = () =>
  new InMemoryProjectsDirectory([
    {
      id: 'checkout',
      name: 'Checkout web',
      components: ['Cart', 'Payment form'],
      members: ['u1'],
    },
    { id: 'pay', name: 'Payments', components: ['Ledger'], members: ['u2'] },
    { id: 'wh', name: 'Warehouse portal', components: [], members: ['u1'] },
  ]);

const valid: CreateDefectInput = {
  title: 'Cart total wrong',
  description: 'The total ignores the discount.',
  projectId: 'checkout',
  component: 'Cart',
  clientRequestId: 'req-1',
};

const file = (name: string, size = 10): Express.Multer.File =>
  ({ originalname: name, mimetype: 'application/octet-stream', buffer: Buffer.alloc(size) }) as Express.Multer.File;

describe('DefectsService create', () => {
  let repo: InMemoryDefectRepository;
  let attachmentsRepo: InMemoryAttachmentsRepository | AttachmentsRepository;
  let service: DefectsService;

  const build = (aRepo: AttachmentsRepository = new InMemoryAttachmentsRepository()) => {
    repo = new InMemoryDefectRepository();
    attachmentsRepo = aRepo;
    service = new DefectsService(repo, directory(), new AttachmentsService(aRepo));
  };
  beforeEach(() => build());

  it('AC1/AC4/AC6/AC7: a member logs with no files, as reporter, with no severity or priority', async () => {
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
  });

  it('AC2: a non-member is refused and nothing is logged', async () => {
    await expect(service.create(member, { ...valid, projectId: 'pay', component: 'Ledger' }, [])).rejects.toBeInstanceOf(
      ForbiddenException,
    );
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

  it('AC13: a project without components cannot be logged against', async () => {
    await expect(
      service.create(member, { ...valid, projectId: 'wh', component: 'x' }, []),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);
    expect(await repo.list()).toHaveLength(0);
  });

  it('AC8: an oversize file is named in a 422 and nothing is logged', async () => {
    const error = await service.create(member, valid, [file('big.pdf', 10 * MB + 1)]).catch((e) => e);
    expect(error).toBeInstanceOf(UnprocessableEntityException);
    expect(error.getResponse()).toMatchObject({ code: 'attachment_failed', files: [{ fileName: 'big.pdf' }] });
    expect(await repo.list()).toHaveLength(0);
  });

  it('AC8: a storage failure names every file, cleans up and logs nothing', async () => {
    const failing = new InMemoryAttachmentsRepository();
    failing.insertMany = () => Promise.reject(new Error('db down'));
    const removeAll = jest.spyOn(failing, 'removeAllForDefect');
    build(failing);
    const error = await service.create(member, valid, [file('a.png'), file('b.txt')]).catch((e) => e);
    expect(error.getResponse().files.map((f: { fileName: string }) => f.fileName)).toEqual(['a.png', 'b.txt']);
    expect(removeAll).toHaveBeenCalled();
    expect(await repo.list()).toHaveLength(0);
  });

  it('AC10: the same request id after a refused upload logs the defect', async () => {
    await expect(service.create(member, valid, [file('x.exe')])).rejects.toBeInstanceOf(UnprocessableEntityException);
    const { created } = await service.create(member, valid, [file('x.png')]);
    expect(created).toBe(true);
    expect(await repo.list()).toHaveLength(1);
  });

  it('AC14: six files are refused', async () => {
    const files = ['1', '2', '3', '4', '5', '6'].map((n) => file(`${n}.png`));
    await expect(service.create(member, valid, files)).rejects.toBeInstanceOf(UnprocessableEntityException);
    expect(await repo.list()).toHaveLength(0);
  });

  it('AC15/AC18: five files, Word and Excel included, are stored with the defect', async () => {
    const files = ['a.png', 'b.pdf', 'c.docx', 'd.xlsx', 'e.txt'].map((n) => file(n, 10 * MB));
    const { defect } = await service.create(member, valid, files);
    expect(defect.attachments).toHaveLength(5);
  });

  it('double submit returns the same defect', async () => {
    const a = await service.create(member, valid, []);
    const b = await service.create(member, valid, []);
    expect(b.created).toBe(false);
    expect(b.defect.id).toBe(a.defect.id);
    expect(await repo.list()).toHaveLength(1);
  });

  it('concurrent submits log one defect', async () => {
    const [a, b] = await Promise.all([service.create(member, valid, []), service.create(member, valid, [])]);
    expect(a.defect.id).toBe(b.defect.id);
    expect(await repo.list()).toHaveLength(1);
  });

  it('AC11: list is newest first and only member projects', async () => {
    await service.create(member, valid, []);
    await service.create(member, { ...valid, title: 'Second', clientRequestId: 'req-2' }, []);
    const list = await service.list(member);
    expect(list.map((d) => d.title)).toEqual(['Second', 'Cart total wrong']);
    expect(await service.list({ ...member, sub: 'u3' })).toEqual([]);
  });

  it('logOptions returns components only for member projects', async () => {
    const options = await service.logOptions(member);
    expect(options.reporter).toBe('Priya Kowalski');
    expect(options.projects.find((p) => p.id === 'pay')).toEqual({
      id: 'pay',
      name: 'Payments',
      member: false,
      components: [],
    });
    expect(options.projects.find((p) => p.id === 'checkout')?.components).toEqual(['Cart', 'Payment form']);
  });
});
