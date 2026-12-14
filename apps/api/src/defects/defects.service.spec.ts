import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Defect, Role } from './defect.types';
import { DefectsService } from './defects.service';
import { InMemoryDefectsRepository } from './in-memory-defects.repository';

const base: Defect = {
  id: 'DEF-0141',
  title: 'Payslip PDF shows last month tax total',
  description: 'The PDF prints the October figure.',
  component: 'Web App / Payslips',
  severity: 'Major',
  priority: 'High',
  reporter: 'Amara Okafor',
  reportedAt: '2026-12-11',
  version: 1,
};

async function setup() {
  const repo = new InMemoryDefectsRepository();
  await repo.save(base);
  await repo.save({ ...base, id: 'DEF-0139', severity: null, priority: null });
  return new DefectsService(repo);
}

const ALL: Role[] = ['reporter', 'developer', 'qa_tester', 'manager_admin'];
const RATERS: Role[] = ['qa_tester', 'manager_admin'];
const OTHERS: Role[] = ['reporter', 'developer'];

describe('DefectsService.update', () => {
  it.each(ALL)('AC1: %s changes the title', async (role) => {
    const service = await setup();
    const updated = await service.update('DEF-0141', { role }, { expectedVersion: 1, title: 'New title' });
    expect(updated.title).toBe('New title');
    expect((await service.get('DEF-0141')).title).toBe('New title');
  });

  it.each(RATERS)('AC2: %s sets a severity that was not entered', async (role) => {
    const service = await setup();
    await service.update('DEF-0139', { role }, { expectedVersion: 1, severity: 'Major' });
    expect((await service.get('DEF-0139')).severity).toBe('Major');
  });

  it.each(RATERS)('AC3: %s changes severity and priority', async (role) => {
    const service = await setup();
    await service.update('DEF-0141', { role }, { expectedVersion: 1, severity: 'Minor', priority: 'Low' });
    expect(await service.get('DEF-0141')).toMatchObject({ severity: 'Minor', priority: 'Low' });
  });

  it.each(RATERS)('lets %s clear severity', async (role) => {
    const service = await setup();
    await service.update('DEF-0141', { role }, { expectedVersion: 1, severity: null });
    expect((await service.get('DEF-0141')).severity).toBeNull();
  });

  it.each(OTHERS)('AC4: %s cannot change severity', async (role) => {
    const service = await setup();
    await expect(
      service.update('DEF-0141', { role }, { expectedVersion: 1, severity: 'Trivial' }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(await service.get('DEF-0141')).toMatchObject({ severity: 'Major', priority: 'High', version: 1 });
  });

  it.each(OTHERS)('AC4: %s cannot change priority', async (role) => {
    const service = await setup();
    await expect(
      service.update('DEF-0141', { role }, { expectedVersion: 1, priority: 'Low' }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(await service.get('DEF-0141')).toMatchObject({ severity: 'Major', priority: 'High', version: 1 });
  });

  it('accepts an unchanged echo of the stored severity from a non-rating role', async () => {
    const service = await setup();
    const updated = await service.update(
      'DEF-0141',
      { role: 'reporter' },
      { expectedVersion: 1, title: 'Echo', severity: 'Major', priority: 'High' },
    );
    expect(updated).toMatchObject({ title: 'Echo', severity: 'Major', priority: 'High' });
  });

  it('rejects a blank title', async () => {
    const service = await setup();
    await expect(
      service.update('DEF-0141', { role: 'reporter' }, { expectedVersion: 1, title: '  ' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects a title over 120 characters', async () => {
    const service = await setup();
    await expect(
      service.update('DEF-0141', { role: 'reporter' }, { expectedVersion: 1, title: 'x'.repeat(121) }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects an unknown severity', async () => {
    const service = await setup();
    await expect(
      service.update('DEF-0141', { role: 'qa_tester' }, { expectedVersion: 1, severity: 'Huge' as never }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects an unknown id', async () => {
    const service = await setup();
    await expect(
      service.update('DEF-9999', { role: 'qa_tester' }, { expectedVersion: 1, title: 'A' }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects a stale version and keeps the first change', async () => {
    const service = await setup();
    const actor = { role: 'developer' as Role };
    await service.update('DEF-0141', actor, { expectedVersion: 1, title: 'A' });
    await expect(
      service.update('DEF-0141', actor, { expectedVersion: 1, title: 'B' }),
    ).rejects.toBeInstanceOf(ConflictException);
    const stored = await service.get('DEF-0141');
    expect(stored.title).toBe('A');
    expect(stored.version).toBe(2);
  });
});
