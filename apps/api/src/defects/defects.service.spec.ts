import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { AttachmentsService } from '../attachments/attachments.service';
import { InMemoryAttachmentsRepository } from '../attachments/in-memory-attachments.repository';
import { InMemoryProjectsDirectory } from './in-memory-projects-directory';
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
  beforeEach(() => {
    service = new DefectsService(
      new InMemoryDefectRepository(seed()),
      new InMemoryProjectsDirectory(),
      new AttachmentsService(new InMemoryAttachmentsRepository()),
    );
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
