import { BadRequestException } from '@nestjs/common';
import { DefectsService } from './defects.service';
import { InMemoryDefectRepository } from './in-memory-defect.repository';
import { Defect } from './defect.types';

const defect = (id: string, title: string, extra: Partial<Defect> = {}): Defect => ({
  id,
  title,
  description: 'Body',
  component: null,
  severity: null,
  priority: null,
  project: 'Payroll',
  attachments: [],
  reporter: 'Amara Okafor',
  reportedAt: '2026-12-11',
  version: 1,
  status: 'Open',
  ...extra,
});

describe('DefectsService > list > search', () => {
  const serviceWith = (defects: Defect[]) => new DefectsService(new InMemoryDefectRepository(defects));
  const titles = async (service: DefectsService, query: { q?: string; status?: string }) =>
    (await service.list(query)).map((d) => d.title);

  it('lists every defect when there is no search term', async () => {
    const service = serviceWith([defect('DEF-1', 'A'), defect('DEF-2', 'B')]);
    expect(await titles(service, {})).toEqual(['A', 'B']);
    expect(await titles(service, { q: '  ' })).toEqual(['A', 'B']);
  });

  it('AC2: finds a defect by id', async () => {
    const service = serviceWith([defect('DEF-1042', 'A'), defect('DEF-1', 'B')]);
    expect(await titles(service, { q: 'DEF-1042' })).toEqual(['A']);
  });

  it('AC5: ignores comments', async () => {
    const withComment = { ...defect('DEF-1', 'Crash'), comments: ['reproduces only in Safari'] } as Defect;
    expect(await serviceWith([withComment]).list({ q: 'Safari' })).toEqual([]);
  });

  it('AC6: composes with the status filter', async () => {
    const service = serviceWith([
      defect('DEF-1', 'Checkout fails on save', { status: 'Open' }),
      defect('DEF-2', 'Checkout crash on load', { status: 'Closed' }),
    ]);
    expect(await titles(service, { q: 'Checkout', status: 'Open' })).toEqual(['Checkout fails on save']);
  });

  it('rejects a search term over 200 characters', async () => {
    await expect(serviceWith([]).list({ q: 'x'.repeat(201) })).rejects.toBeInstanceOf(BadRequestException);
  });

  it('AC12: searches 100,000 defects within 2 seconds', async () => {
    const many = Array.from({ length: 100_000 }, (_, i) =>
      defect(`DEF-${i}`, i % 1000 === 0 ? 'Checkout fails on save' : `Other defect ${i}`, {
        description: 'A realistic description of the problem that spans a sentence or two of text. '.repeat(3),
      }),
    );
    const service = serviceWith(many);
    const start = performance.now();
    const found = await service.list({ q: 'checkout fai' });
    expect(performance.now() - start).toBeLessThan(2000);
    expect(found).toHaveLength(100);
  });
});
