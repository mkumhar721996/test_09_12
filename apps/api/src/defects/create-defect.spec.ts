import { BadRequestException } from '@nestjs/common';
import { validateNewDefect } from './create-defect';

const valid = { title: 't', description: 'd', project: 'P', component: 'C' };

function fieldErrors(body: unknown): Record<string, string> {
  try {
    validateNewDefect(body);
  } catch (e) {
    expect(e).toBeInstanceOf(BadRequestException);
    return ((e as BadRequestException).getResponse() as { fieldErrors: Record<string, string> }).fieldErrors;
  }
  throw new Error('expected validation to fail');
}

describe('validateNewDefect', () => {
  it('rejects a blank title only (AC2)', () => {
    expect(() => validateNewDefect({ ...valid, title: '  ' })).toThrow(BadRequestException);
    expect(Object.keys(fieldErrors({ ...valid, title: '  ' }))).toEqual(['title']);
  });

  it('rejects a missing description only (AC2)', () => {
    expect(Object.keys(fieldErrors({ ...valid, description: undefined }))).toEqual(['description']);
  });

  it.each(['project', 'component'])('rejects an empty %s as a component error (AC2)', (key) => {
    expect(Object.keys(fieldErrors({ ...valid, [key]: '' }))).toEqual(['component']);
  });

  it('rejects a body that is not an object', () => {
    expect(Object.keys(fieldErrors(null))).toEqual(['title', 'description', 'component']);
  });

  it('defaults severity and priority to null (AC3, AC8)', () => {
    expect(validateNewDefect(valid)).toEqual({ ...valid, severity: null, priority: null });
    expect(validateNewDefect({ ...valid, severity: '', priority: '' })).toMatchObject({
      severity: null,
      priority: null,
    });
  });

  it('trims strings and keeps valid severity and priority', () => {
    expect(validateNewDefect({ ...valid, title: ' t ', severity: 'Major', priority: 'High' })).toEqual({
      ...valid,
      severity: 'Major',
      priority: 'High',
    });
  });

  it('rejects values outside the sets', () => {
    expect(() => validateNewDefect({ ...valid, severity: 'Huge' })).toThrow(BadRequestException);
    expect(() => validateNewDefect({ ...valid, priority: 'Urgent' })).toThrow(BadRequestException);
  });
});
