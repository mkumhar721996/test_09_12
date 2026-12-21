import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { DefectsService } from './defects.service';
import { InMemoryDefectRepository } from './in-memory-defect.repository';
import { Defect, Role } from './defect.types';

const T = 'tenant-a';

const seed = (): Defect[] => [
  {
    id: 'DEF-0141',
    title: "Payslip PDF shows last month's tax total",
    description: 'The PDF prints the October figure.',
    component: 'Web App / Payslips',
    severity: 'Major',
    priority: 'High',
    project: 'Payroll',
    attachments: [],
    reporter: 'Amara Okafor',
    reportedAt: '2026-12-11',
    version: 1,
  },
  {
    id: 'DEF-0139',
    title: 'Leave request date picker ignores weekends setting',
    description: 'The picker accepts a Saturday.',
    component: 'Web App / Leave requests',
    severity: null,
    priority: null,
    project: 'Payroll',
    attachments: [],
    reporter: 'Amara Okafor',
    reportedAt: '2026-12-09',
    version: 1,
  },
];

describe('DefectsService', () => {
  let service: DefectsService;
  let repository: InMemoryDefectRepository;
  beforeEach(() => {
    repository = new InMemoryDefectRepository(seed(), T);
    service = new DefectsService(repository);
  });

  const allRoles: Role[] = ['reporter', 'developer', 'qa_tester', 'manager_admin'];
  const raters: Role[] = ['qa_tester', 'manager_admin'];
  const others: Role[] = ['reporter', 'developer'];

  it.each(allRoles)('AC2: %s changes the title, description and component', async (role) => {
    const updated = await service.update(
      T,
      'DEF-0141',
      { role },
      { expectedVersion: 1, title: ' New ', description: 'Body', component: 'Payments' },
    );
    expect(updated).toMatchObject({ title: 'New', description: 'Body', component: 'Payments', version: 2 });
    expect(await service.get(T, 'DEF-0141')).toMatchObject({ title: 'New', component: 'Payments' });
  });

  it.each(raters)('AC3: %s changes severity', async (role) => {
    await expect(
      service.update(T, 'DEF-0141', { role }, { expectedVersion: 1, severity: 'Minor' }),
    ).resolves.toMatchObject({ severity: 'Minor' });
  });

  it.each(raters)('AC4: %s changes priority', async (role) => {
    await expect(
      service.update(T, 'DEF-0141', { role }, { expectedVersion: 1, priority: 'Low' }),
    ).resolves.toMatchObject({ priority: 'Low' });
  });

  it.each(raters)('%s sets a severity that was not entered and may clear it', async (role) => {
    await service.update(T, 'DEF-0139', { role }, { expectedVersion: 1, severity: 'Major' });
    expect((await service.get(T, 'DEF-0139')).severity).toBe('Major');
    await service.update(T, 'DEF-0139', { role }, { expectedVersion: 2, severity: null });
    expect((await service.get(T, 'DEF-0139')).severity).toBeNull();
  });

  it.each(others)('AC5: %s cannot change severity', async (role) => {
    const save = jest.spyOn(repository, 'save');
    await expect(
      service.update(T, 'DEF-0141', { role }, { expectedVersion: 1, severity: 'Trivial' }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(save).not.toHaveBeenCalled();
    expect(await service.get(T, 'DEF-0141')).toMatchObject({ severity: 'Major', priority: 'High', version: 1 });
  });

  it.each(others)('AC5: %s cannot change priority', async (role) => {
    const save = jest.spyOn(repository, 'save');
    await expect(
      service.update(T, 'DEF-0141', { role }, { expectedVersion: 1, priority: 'Low' }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(save).not.toHaveBeenCalled();
    expect(await service.get(T, 'DEF-0141')).toMatchObject({ severity: 'Major', priority: 'High', version: 1 });
  });

  it.each(others)('%s may echo the unchanged severity and priority', async (role) => {
    const updated = await service.update(
      T,
      'DEF-0141',
      { role },
      { expectedVersion: 1, title: 'T', severity: 'Major', priority: 'High' },
    );
    expect(updated).toMatchObject({ title: 'T', severity: 'Major', priority: 'High' });
  });

  it('rejects a blank title', async () => {
    await expect(
      service.update(T, 'DEF-0141', { role: 'reporter' }, { expectedVersion: 1, title: '  ' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects a title over 120 characters', async () => {
    await expect(
      service.update(T, 'DEF-0141', { role: 'reporter' }, { expectedVersion: 1, title: 'x'.repeat(121) }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects a component over 80 characters', async () => {
    await expect(
      service.update(T, 'DEF-0141', { role: 'reporter' }, { expectedVersion: 1, component: 'x'.repeat(81) }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects a description over 5000 characters', async () => {
    await expect(
      service.update(T, 'DEF-0141', { role: 'reporter' }, { expectedVersion: 1, description: 'x'.repeat(5001) }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects an unknown severity', async () => {
    await expect(
      service.update(T, 'DEF-0141', { role: 'qa_tester' }, { expectedVersion: 1, severity: 'Huge' as never }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects a missing expectedVersion', async () => {
    await expect(
      service.update(T, 'DEF-0141', { role: 'qa_tester' }, { title: 'A' } as never),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects an unknown id', async () => {
    await expect(
      service.update(T, 'DEF-9999', { role: 'qa_tester' }, { expectedVersion: 1, title: 'A' }),
    ).rejects.toBeInstanceOf(NotFoundException);
    await expect(service.get(T, 'DEF-9999')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('does not show a defect to another tenant', async () => {
    await expect(service.get('tenant-b', 'DEF-0141')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('AC6: rejects a stale version, keeps the first change and reports the current version', async () => {
    const actor = { role: 'qa_tester' as Role };
    const first = await service.update(T, 'DEF-0141', actor, { expectedVersion: 1, title: 'A' });
    expect(first.version).toBe(2);
    const stale = service.update(T, 'DEF-0141', actor, { expectedVersion: 1, title: 'B' });
    await expect(stale).rejects.toBeInstanceOf(ConflictException);
    await expect(stale).rejects.toMatchObject({ response: { currentVersion: 2 } });
    expect((await service.get(T, 'DEF-0141')).title).toBe('A');
  });

  it('AC6: a lost compare-and-set at the store is also a conflict', async () => {
    jest.spyOn(repository, 'save').mockResolvedValueOnce(false);
    await expect(
      service.update(T, 'DEF-0141', { role: 'qa_tester' }, { expectedVersion: 1, title: 'A' }),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});
