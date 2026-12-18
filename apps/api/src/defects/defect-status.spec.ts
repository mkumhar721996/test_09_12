import { DEFECT_STATUSES, DefectStatus, isAllowedTransition, isDefectStatus } from './defect-status';

const ALLOWED: [DefectStatus, DefectStatus][] = [
  ['New', 'Triaged'],
  ['Triaged', 'In Progress'],
  ['In Progress', 'Resolved'],
  ['Resolved', 'Verified'],
  ['Verified', 'Closed'],
  ['Resolved', 'In Progress'],
  ['Verified', 'In Progress'],
  ['Closed', 'In Progress'],
];

describe('defect-status', () => {
  it('lists exactly the six states in order', () => {
    expect([...DEFECT_STATUSES]).toEqual(['New', 'Triaged', 'In Progress', 'Resolved', 'Verified', 'Closed']);
  });

  it('recognises known statuses only', () => {
    expect(isDefectStatus('Closed')).toBe(true);
    expect(isDefectStatus('Done')).toBe(false);
    expect(isDefectStatus(3)).toBe(false);
  });

  it.each(ALLOWED)('allows %s -> %s', (from, to) => {
    expect(isAllowedTransition(from, to)).toBe(true);
  });

  it('refuses every other pair', () => {
    for (const from of DEFECT_STATUSES) {
      for (const to of DEFECT_STATUSES) {
        const allowed = ALLOWED.some(([a, b]) => a === from && b === to);
        expect([from, to, isAllowedTransition(from, to)]).toEqual([from, to, allowed]);
      }
    }
  });
});
