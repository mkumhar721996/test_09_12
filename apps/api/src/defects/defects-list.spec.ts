import { BadRequestException } from '@nestjs/common';
import { DefectsService } from './defects.service';
import { InMemoryDefectRepository } from './in-memory-defect.repository';
import { Defect, PRIORITIES, SEVERITIES, STATUSES } from './defect.types';

const make = (n: number, over: Partial<Defect> = {}): Defect => ({
  id: `DEF-${n}`,
  title: `Defect ${n}`,
  description: '',
  severity: 'Major',
  priority: 'High',
  project: 'Checkout web',
  component: null,
  attachments: [],
  reporter: 'R',
  reportedAt: '2026-12-01',
  version: 1,
  status: 'Open',
  assignee: 'Maya Okafor',
  updatedAt: new Date(Date.UTC(2026, 11, 1, 0, 0, n)).toISOString(),
  ...over,
});

const many = (count: number): Defect[] =>
  Array.from({ length: count }, (_, i) =>
    make(i + 1, {
      status: STATUSES[i % STATUSES.length],
      severity: SEVERITIES[i % SEVERITIES.length],
      priority: PRIORITIES[i % PRIORITIES.length],
      project: i % 2 ? 'Billing API' : 'Checkout web',
      assignee: i % 3 ? 'Maya Okafor' : null,
    }),
  );

const ids = (items: Defect[]) => items.map((d) => d.id);
const serviceWith = (defects: Defect[]) => new DefectsService(new InMemoryDefectRepository(defects));

describe('DefectsService > list', () => {
  it('AC1: filters by each field', async () => {
    const service = serviceWith(many(40));
    for (const [key, value] of [
      ['status', 'Reopened'],
      ['severity', 'Minor'],
      ['priority', 'Low'],
      ['assignee', 'Maya Okafor'],
      ['project', 'Billing API'],
    ] as const) {
      const page = await service.list({ [key]: value });
      expect(page.items.length).toBeGreaterThan(0);
      expect(page.items.every((d) => d[key] === value)).toBe(true);
    }
    const unassigned = await service.list({ assignee: 'unassigned' });
    expect(unassigned.items.length).toBeGreaterThan(0);
    expect(unassigned.items.every((d) => d.assignee === null)).toBe(true);
  });

  it('AC2: defaults to most recently updated first', async () => {
    const service = serviceWith([make(1), make(3), make(2)]);
    expect(ids((await service.list({})).items)).toEqual(['DEF-3', 'DEF-2', 'DEF-1']);
  });

  it('AC3: sorts by every column in both directions', async () => {
    const defects = [
      make(10, { title: 'b', project: 'B', status: 'Closed', severity: 'Trivial', priority: 'Low', assignee: 'Zed', updatedAt: '2026-12-03T00:00:00.000Z' }),
      make(2, { title: 'c', project: 'A', status: 'Open', severity: 'Critical', priority: 'Critical', assignee: null, updatedAt: '2026-12-01T00:00:00.000Z' }),
      make(3, { title: 'a', project: 'C', status: 'Resolved', severity: 'Major', priority: 'High', assignee: 'Amy', updatedAt: '2026-12-02T00:00:00.000Z' }),
    ];
    const service = serviceWith(defects);
    const order = async (sort: string, dir: string) => ids((await service.list({ sort, dir })).items);
    expect(await order('id', 'asc')).toEqual(['DEF-2', 'DEF-3', 'DEF-10']);
    expect(await order('id', 'desc')).toEqual(['DEF-10', 'DEF-3', 'DEF-2']);
    expect(await order('title', 'asc')).toEqual(['DEF-3', 'DEF-10', 'DEF-2']);
    expect(await order('project', 'asc')).toEqual(['DEF-2', 'DEF-10', 'DEF-3']);
    expect(await order('status', 'asc')).toEqual(['DEF-2', 'DEF-3', 'DEF-10']);
    expect(await order('status', 'desc')).toEqual(['DEF-10', 'DEF-3', 'DEF-2']);
    expect(await order('severity', 'asc')).toEqual(['DEF-2', 'DEF-3', 'DEF-10']);
    expect(await order('priority', 'desc')).toEqual(['DEF-10', 'DEF-3', 'DEF-2']);
    expect(await order('assignee', 'asc')).toEqual(['DEF-3', 'DEF-10', 'DEF-2']);
    expect(await order('assignee', 'desc')).toEqual(['DEF-10', 'DEF-3', 'DEF-2']);
    expect(await order('updatedAt', 'asc')).toEqual(['DEF-2', 'DEF-3', 'DEF-10']);
  });

  it('AC3: ties break on id so pages are stable', async () => {
    const service = serviceWith([make(3), make(1), make(2)].map((d) => ({ ...d, project: 'Same' })));
    expect(ids((await service.list({ sort: 'project', dir: 'asc' })).items)).toEqual(['DEF-1', 'DEF-2', 'DEF-3']);
  });

  it('AC3: rejects an unknown sort column or direction', async () => {
    const service = serviceWith([]);
    await expect(service.list({ sort: 'bogus' })).rejects.toBeInstanceOf(BadRequestException);
    await expect(service.list({ dir: 'sideways' })).rejects.toBeInstanceOf(BadRequestException);
    await expect(service.list({ offset: '-1' })).rejects.toBeInstanceOf(BadRequestException);
  });

  it('AC4: returns 25 of 61 with the total', async () => {
    const page = await serviceWith(many(61)).list({});
    expect(page.items).toHaveLength(25);
    expect(page.total).toBe(61);
  });

  it('AC5/AC6: lists defects from every project', async () => {
    const page = await serviceWith(many(6)).list({});
    expect(new Set(page.items.map((d) => d.project))).toEqual(new Set(['Checkout web', 'Billing API']));
  });

  it('AC7: filters combine with AND', async () => {
    const defects = [
      make(1, { status: 'Open', severity: 'Critical' }),
      make(2, { status: 'Open', severity: 'Minor' }),
      make(3, { status: 'Closed', severity: 'Critical' }),
    ];
    const page = await serviceWith(defects).list({ status: 'Open', severity: 'Critical' });
    expect(ids(page.items)).toEqual(['DEF-1']);
    expect(page.total).toBe(1);
  });

  it('AC8: a filter that matches nothing returns an empty page', async () => {
    expect(await serviceWith(many(5)).list({ project: 'Nope' })).toEqual({ items: [], total: 0 });
  });

  it('ignores empty-string filters', async () => {
    expect((await serviceWith(many(5)).list({ status: '' })).total).toBe(5);
  });

  it('AC10: the next page has no overlap and the last page is short', async () => {
    const service = serviceWith(many(61));
    const first = await service.list({});
    const second = await service.list({ offset: '25' });
    expect(second.items).toHaveLength(25);
    expect(ids(first.items).filter((i) => ids(second.items).includes(i))).toEqual([]);
    expect(await service.list({ offset: '50' })).toMatchObject({ total: 61 });
    expect((await service.list({ offset: '50' })).items).toHaveLength(11);
  });

  it('AC13: exactly 25 defects are all shown', async () => {
    const page = await serviceWith(many(25)).list({});
    expect(page.items).toHaveLength(25);
    expect(page.total).toBe(25);
  });

  it('update() bumps updatedAt', async () => {
    const service = serviceWith([make(1)]);
    const before = (await service.get('DEF-1')).updatedAt;
    const next = await service.update('DEF-1', { role: 'reporter' }, { expectedVersion: 1, title: 'New' });
    expect(next.updatedAt > before).toBe(true);
  });
});
