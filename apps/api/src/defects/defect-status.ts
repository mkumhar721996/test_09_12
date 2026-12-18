export const DEFECT_STATUSES = ['New', 'Triaged', 'In Progress', 'Resolved', 'Verified', 'Closed'] as const;
export type DefectStatus = (typeof DEFECT_STATUSES)[number];

export const isDefectStatus = (v: unknown): v is DefectStatus =>
  typeof v === 'string' && (DEFECT_STATUSES as readonly string[]).includes(v);

/** States that may go back to In Progress (failed verification, reopen). */
const BACK_TO_IN_PROGRESS: readonly DefectStatus[] = ['Resolved', 'Verified', 'Closed'];

/** Allowed moves: one forward step, or back to In Progress from Resolved, Verified or Closed. */
export function isAllowedTransition(from: DefectStatus, to: DefectStatus): boolean {
  if (to === 'In Progress' && BACK_TO_IN_PROGRESS.includes(from)) return true;
  return DEFECT_STATUSES.indexOf(to) === DEFECT_STATUSES.indexOf(from) + 1;
}
