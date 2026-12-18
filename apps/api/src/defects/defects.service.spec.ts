import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
  UnauthorizedException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { DEFECT_STATUSES, DefectStatus, isAllowedTransition } from './defect-status';
import { DefectsService } from './defects.service';
import { InMemoryDefectRepository } from './in-memory-defect.repository';
import { Defect, Role } from './defect.types';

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
    status: 'New',
    history: [],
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
    status: 'New',
    history: [],
  },
];

describe('DefectsService', () => {
  let service: DefectsService;
  beforeEach(() => {
    service = new DefectsService(new InMemoryDefectRepository(seed()));
  });

  const allRoles: Role[] = ['reporter', 'developer', 'qa_tester', 'manager_admin'];
  const raters: Role[] = ['qa_tester', 'manager_admin'];
  const others: Role[] = ['reporter', 'developer'];

  it.each(allRoles)('AC1: %s changes the title', async (role) => {
    const updated = await service.update('DEF-0141', { role }, { expectedVersion: 1, title: 'New title' });
    expect(updated.title).toBe('New title');
    expect((await service.get('DEF-0141')).title).toBe('New title');
  });

  it.each(raters)('AC2: %s sets a severity that was not entered', async (role) => {
    await service.update('DEF-0139', { role }, { expectedVersion: 1, severity: 'Major' });
    expect((await service.get('DEF-0139')).severity).toBe('Major');
  });

  it.each(raters)('AC3: %s changes severity and priority', async (role) => {
    await service.update('DEF-0141', { role }, { expectedVersion: 1, severity: 'Minor', priority: 'Low' });
    expect(await service.get('DEF-0141')).toMatchObject({ severity: 'Minor', priority: 'Low' });
  });

  it.each(raters)('%s may clear severity', async (role) => {
    await service.update('DEF-0141', { role }, { expectedVersion: 1, severity: null });
    expect((await service.get('DEF-0141')).severity).toBeNull();
  });

  it.each(others)('AC4: %s cannot change severity', async (role) => {
    await expect(
      service.update('DEF-0141', { role }, { expectedVersion: 1, severity: 'Trivial' }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(await service.get('DEF-0141')).toMatchObject({ severity: 'Major', priority: 'High', version: 1 });
  });

  it.each(others)('AC4: %s cannot change priority', async (role) => {
    await expect(
      service.update('DEF-0141', { role }, { expectedVersion: 1, priority: 'Low' }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(await service.get('DEF-0141')).toMatchObject({ severity: 'Major', priority: 'High', version: 1 });
  });

  it.each(others)('%s may echo the unchanged severity and priority', async (role) => {
    const updated = await service.update(
      'DEF-0141',
      { role },
      { expectedVersion: 1, title: 'T', severity: 'Major', priority: 'High' },
    );
    expect(updated).toMatchObject({ title: 'T', severity: 'Major', priority: 'High' });
  });

  it('rejects a blank title', async () => {
    await expect(
      service.update('DEF-0141', { role: 'reporter' }, { expectedVersion: 1, title: '  ' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects a title over 120 characters', async () => {
    await expect(
      service.update('DEF-0141', { role: 'reporter' }, { expectedVersion: 1, title: 'x'.repeat(121) }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects an unknown severity', async () => {
    await expect(
      service.update('DEF-0141', { role: 'qa_tester' }, { expectedVersion: 1, severity: 'Huge' as never }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects a missing expectedVersion', async () => {
    await expect(
      service.update('DEF-0141', { role: 'qa_tester' }, { title: 'A' } as never),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects an unknown id', async () => {
    await expect(
      service.update('DEF-9999', { role: 'qa_tester' }, { expectedVersion: 1, title: 'A' }),
    ).rejects.toBeInstanceOf(NotFoundException);
    await expect(service.get('DEF-9999')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects a stale version and keeps the first change', async () => {
    const actor = { role: 'qa_tester' as Role };
    const first = await service.update('DEF-0141', actor, { expectedVersion: 1, title: 'A' });
    expect(first.version).toBe(2);
    await expect(service.update('DEF-0141', actor, { expectedVersion: 1, title: 'B' })).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect((await service.get('DEF-0141')).title).toBe('A');
  });
});

describe('DefectsService.changeStatus', () => {
  const withStatus = (status: DefectStatus): DefectsService =>
    new DefectsService(new InMemoryDefectRepository(seed().map((d) => ({ ...d, status }))));
  const actor = { sub: 'u1' };

  afterEach(() => jest.useRealTimers());

  it('AC1: a defect starts in a known status', async () => {
    const defect = await withStatus('New').get('DEF-0141');
    expect(defect.status).toBe('New');
    expect(DEFECT_STATUSES).toContain(defect.status);
  });

  it.each([
    ['New', 'Triaged'],
    ['Triaged', 'In Progress'],
    ['In Progress', 'Resolved'],
    ['Resolved', 'Verified'],
    ['Verified', 'Closed'],
  ] as [DefectStatus, DefectStatus][])('AC2: %s moves forward to %s', async (a, b) => {
    const res = await withStatus(a).changeStatus('DEF-0141', actor, { to: b, expectedVersion: 1 });
    expect(res.status).toBe(b);
    expect(DEFECT_STATUSES).toContain(res.status);
  });

  it('AC3: failed verification returns Resolved to In Progress', async () => {
    const res = await withStatus('Resolved').changeStatus('DEF-0141', actor, {
      to: 'In Progress',
      expectedVersion: 1,
    });
    expect(res.status).toBe('In Progress');
  });

  it.each(['Resolved', 'Verified', 'Closed'] as DefectStatus[])('AC4: reopen %s to In Progress', async (a) => {
    const res = await withStatus(a).changeStatus('DEF-0141', actor, { to: 'In Progress', expectedVersion: 1 });
    expect(res.status).toBe('In Progress');
  });

  const refused: [DefectStatus, DefectStatus][] = DEFECT_STATUSES.flatMap((a) =>
    DEFECT_STATUSES.filter((b) => !isAllowedTransition(a, b)).map((b): [DefectStatus, DefectStatus] => [a, b]),
  );

  it('has 28 refused pairs', () => {
    expect(refused).toHaveLength(28);
  });

  it.each(refused)('AC5/AC6: %s -> %s is refused and leaves the defect unchanged', async (a, b) => {
    const service = withStatus(a);
    const before = await service.get('DEF-0141');
    await expect(service.changeStatus('DEF-0141', actor, { to: b, expectedVersion: 1 })).rejects.toBeInstanceOf(
      UnprocessableEntityException,
    );
    expect(await service.get('DEF-0141')).toEqual(before);
  });

  it('AC8: each accepted move appends a history entry, a refused one adds none', async () => {
    const service = withStatus('New');
    const first = await service.changeStatus('DEF-0141', actor, { to: 'Triaged', expectedVersion: 1 });
    expect(first.history).toHaveLength(1);
    expect(first.history[0]).toMatchObject({ from: 'New', to: 'Triaged' });
    const second = await service.changeStatus('DEF-0141', actor, { to: 'In Progress', expectedVersion: 2 });
    expect(second.history).toHaveLength(2);
    expect(second.history[0]).toEqual(first.history[0]);
    await expect(
      service.changeStatus('DEF-0141', actor, { to: 'New', expectedVersion: 3 }),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);
    expect((await service.get('DEF-0141')).history).toHaveLength(2);
  });

  it('AC9: the entry records who and when', async () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-12-18T10:00:00.000Z'));
    const res = await withStatus('New').changeStatus('DEF-0141', actor, { to: 'Triaged', expectedVersion: 1 });
    expect(res.history[0]).toMatchObject({ actorId: 'u1', at: '2026-12-18T10:00:00.000Z' });
  });

  it('rejects a missing actor, bad status, bad version, stale version and unknown defect', async () => {
    const service = withStatus('New');
    await expect(service.changeStatus('DEF-0141', {}, { to: 'Triaged', expectedVersion: 1 })).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    await expect(service.changeStatus('DEF-0141', actor, { to: 'Done', expectedVersion: 1 })).rejects.toBeInstanceOf(
      BadRequestException,
    );
    await expect(
      service.changeStatus('DEF-0141', actor, { to: 'Triaged', expectedVersion: 'x' as unknown as number }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.changeStatus('DEF-0141', actor, { to: 'Triaged', expectedVersion: 9 }),
    ).rejects.toBeInstanceOf(ConflictException);
    await expect(service.changeStatus('NOPE', actor, { to: 'Triaged', expectedVersion: 1 })).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
