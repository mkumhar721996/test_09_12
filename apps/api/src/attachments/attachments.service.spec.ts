import { MB } from './attachment-rules';
import { AttachmentsService } from './attachments.service';
import { InMemoryAttachmentsRepository } from './in-memory-attachments.repository';

const user = { sub: 'Amara Okafor', tenantId: 'tenant-a', roles: ['Reporter'] };
const defectId = 'defect-1';

const file = (originalname: string, size: number) =>
  ({ originalname, mimetype: 'application/octet-stream', buffer: Buffer.alloc(size) }) as Express.Multer.File;

describe('AttachmentsService', () => {
  let service: AttachmentsService;

  beforeEach(() => {
    service = new AttachmentsService(new InMemoryAttachmentsRepository());
  });

  it('lists an attached file on a later read (AC 1, 2)', async () => {
    await service.upload(user, defectId, [file('notes.txt', 4)]);
    const list = await service.list(user, defectId);
    expect(list.items.map((i) => i.fileName)).toEqual(['notes.txt']);
    expect(list.usedBytes).toBe(4);
  });

  it('accepts 5 MB at 45 MB used and refuses 5.5 MB (AC 7, 8)', async () => {
    await service.upload(user, defectId, [
      file('a.log', 10 * MB),
      file('b.log', 10 * MB),
      file('c.log', 10 * MB),
      file('d.log', 10 * MB),
      file('e.log', 5 * MB),
    ]);
    const refused = await service.upload(user, defectId, [file('f.log', Math.round(5.5 * MB))]);
    expect(refused.attached).toEqual([]);
    expect(refused.rejected[0]).toMatchObject({ reason: 'quota', message: expect.stringContaining('50 MB per-defect limit') });

    // 5 MB of the 5 MB left is accepted.
    const fits = await service.upload(user, defectId, [file('g.log', 5 * MB)]);
    expect(fits.attached).toHaveLength(1);
  });

  it('refuses a file after another in the same upload fills the defect', async () => {
    const res = await service.upload(user, defectId, [
      file('a.log', 10 * MB),
      file('b.log', 10 * MB),
      file('c.log', 10 * MB),
      file('d.log', 10 * MB),
      file('e.log', 10 * MB),
      file('f.log', 1),
    ]);
    expect(res.attached).toHaveLength(5);
    expect(res.rejected).toEqual([expect.objectContaining({ fileName: 'f.log', reason: 'quota' })]);
  });
});
