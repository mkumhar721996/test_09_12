import { evaluateUpload, MB } from './attachment-rules';

describe('evaluateUpload', () => {
  it('accepts a PDF of exactly 10 MB (AC 5)', () => {
    expect(evaluateUpload([{ name: 'a.pdf', size: 10 * MB }], 0).accepted).toEqual([0]);
  });

  it('accepts a Word document of exactly 10 MB', () => {
    expect(evaluateUpload([{ name: 'report.docx', size: 10 * MB }], 0).accepted).toEqual([0]);
  });

  it('rejects an image just over 10 MB', () => {
    const r = evaluateUpload([{ name: 'big.png', size: 10 * MB + 1 }], 0);
    expect(r.rejected[0]).toMatchObject({ reason: 'size' });
  });

  it.each(['installer.exe', 'logo.svg', 'bundle.zip'])('rejects %s as neither image nor document', (name) => {
    expect(evaluateUpload([{ name, size: 3 * MB }], 0).rejected[0]).toMatchObject({ reason: 'type' });
  });

  it('rejects a PDF of 10.5 MB for the per-file limit (AC 6)', () => {
    const r = evaluateUpload([{ name: 'a.pdf', size: 10.5 * MB }], 0);
    expect(r.accepted).toEqual([]);
    expect(r.rejected[0]).toMatchObject({
      index: 0,
      reason: 'size',
      message: 'It is 10.5 MB and the limit is 10 MB per file.',
    });
  });

  it('accepts 5 MB on top of 45 MB (AC 7), reaching exactly 50 MB', () => {
    expect(evaluateUpload([{ name: 'a.log', size: 5 * MB }], 45 * MB).accepted).toEqual([0]);
  });

  it('rejects 5.5 MB on top of 45 MB for the per-defect limit (AC 8)', () => {
    const r = evaluateUpload([{ name: 'a.log', size: 5.5 * MB }], 45 * MB);
    expect(r.rejected[0]).toMatchObject({
      reason: 'quota',
      message: expect.stringContaining('50 MB per-defect limit'),
    });
    expect(r.rejected[0].message).toContain('5 MB left');
  });

  it('rejects a type that is not allowed (AC 4)', () => {
    const r = evaluateUpload([{ name: 'x.exe', size: 1 }], 0);
    expect(r.rejected[0].reason).toBe('type');
    expect(r.rejected[0].message).toBe(
      'Only images and documents can be attached. Convert it to a PDF or an image, then try again.',
    );
  });

  it('rejects a name without an extension', () => {
    expect(evaluateUpload([{ name: 'noext', size: 1 }], 0).rejected[0].reason).toBe('type');
  });

  it.each(['png', 'jpg', 'jpeg', 'gif', 'webp', 'log', 'txt', 'pdf', 'doc', 'docx', 'odt', 'rtf', 'xls', 'xlsx', 'csv'])('accepts .%s in any case', (ext) => {
    const files = [
      { name: `a.${ext}`, size: 1 },
      { name: `a.${ext.toUpperCase()}`, size: 1 },
    ];
    expect(evaluateUpload(files, 0).accepted).toEqual([0, 1]);
  });

  it('keeps the PNG when another file has a type that is not allowed (AC 9)', () => {
    const r = evaluateUpload(
      [
        { name: 'a.png', size: MB },
        { name: 'b.exe', size: MB },
      ],
      0,
    );
    expect(r.accepted).toEqual([0]);
    expect(r.rejected).toHaveLength(1);
    expect(r.rejected[0]).toMatchObject({ index: 1, reason: 'type' });
  });

  it('keeps the PNG when a PDF is 10.5 MB (AC 10)', () => {
    const r = evaluateUpload(
      [
        { name: 'a.png', size: MB },
        { name: 'b.pdf', size: 10.5 * MB },
      ],
      0,
    );
    expect(r.accepted).toEqual([0]);
    expect(r.rejected[0]).toMatchObject({ index: 1, reason: 'size' });
  });

  it('rejects an empty file instead of letting it reach the database', () => {
    const r = evaluateUpload([{ name: 'a.txt', size: 0 }], 0);
    expect(r.accepted).toEqual([]);
    expect(r.rejected[0]).toMatchObject({ reason: 'size', message: expect.stringContaining('empty') });
  });

  it('does not count a refused file toward the running total', () => {
    const r = evaluateUpload(
      [
        { name: 'a.pdf', size: 10.5 * MB },
        { name: 'b.log', size: 5 * MB },
      ],
      45 * MB,
    );
    expect(r.accepted).toEqual([1]);
  });

  it('counts accepted files in order toward the running total', () => {
    const r = evaluateUpload(
      [
        { name: 'a.log', size: 4 * MB },
        { name: 'b.log', size: 4 * MB },
        { name: 'c.log', size: 1 * MB },
      ],
      43 * MB,
    );
    expect(r.accepted).toEqual([0, 2]);
    expect(r.rejected[0]).toMatchObject({ index: 1, reason: 'quota' });
  });
});
