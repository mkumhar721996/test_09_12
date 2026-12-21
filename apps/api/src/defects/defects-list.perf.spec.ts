import { DefectsService } from './defects.service';
import { InMemoryDefectRepository } from './in-memory-defect.repository';
import { Defect, PRIORITIES, SEVERITIES, STATUSES } from './defect.types';

const SIZE = 100_000;
const BUDGET_MS = 2000;

const defects = (): Defect[] =>
  Array.from({ length: SIZE }, (_, i) => ({
    id: `DEF-${i + 1}`,
    title: `Defect ${i + 1}`,
    description: '',
    severity: SEVERITIES[i % SEVERITIES.length],
    priority: PRIORITIES[i % PRIORITIES.length],
    project: `Project ${i % 7}`,
    component: null,
    attachments: [],
    reporter: 'R',
    reportedAt: '2026-12-01',
    version: 1,
    status: STATUSES[i % STATUSES.length],
    assignee: i % 4 ? `User ${i % 10}` : null,
    updatedAt: new Date(Date.UTC(2026, 0, 1) + i * 60_000).toISOString(),
  }));

describe('Defect list performance', () => {
  const service = new DefectsService(new InMemoryDefectRepository(defects()));

  it.each([
    ['default query', {}],
    ['filtered query', { status: 'Open', project: 'Project 3' }],
    ['non-default sort', { sort: 'severity', dir: 'asc' }],
  ])('AC11: first page of 100,000 defects within 2 seconds (%s)', async (_name, query) => {
    const start = performance.now();
    const page = await service.list(query);
    expect(performance.now() - start).toBeLessThan(BUDGET_MS);
    expect(page.items.length).toBe(25);
  });
});
