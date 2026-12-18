import { DefectStatus } from './defect-status';

export type { DefectStatus };
export type Role = 'reporter' | 'developer' | 'qa_tester' | 'manager_admin';
export const SEVERITIES = ['Critical', 'Major', 'Minor', 'Trivial'] as const;
export const PRIORITIES = ['Critical', 'High', 'Medium', 'Low'] as const;
export type Severity = (typeof SEVERITIES)[number];
export type Priority = (typeof PRIORITIES)[number];

/** Only these roles may set or change severity and priority. */
export const RATING_ROLES: Role[] = ['qa_tester', 'manager_admin'];

export interface DefectAttachment {
  id: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
}

export interface Defect {
  id: string;
  title: string;
  description: string;
  severity: string | null;
  priority: string | null;
  project: string;
  component: string | null;
  attachments: DefectAttachment[];
  reporter: string;
  reportedAt: string;
  version: number;
  status: DefectStatus;
  history: StatusChange[];
}

export interface StatusChange {
  from: DefectStatus;
  to: DefectStatus;
  actorId: string;
  /** ISO-8601 UTC timestamp. */
  at: string;
}

export interface ChangeStatusInput {
  to: string;
  expectedVersion: number;
}

export interface UpdateDefectInput {
  expectedVersion: number;
  title?: string;
  description?: string;
  component?: string;
  severity?: Severity | null;
  priority?: Priority | null;
}

export interface DefectRepository {
  findById(id: string): Promise<Defect | null>;
  /** Compare-and-set: writes only if the stored version equals expectedVersion; false when it does not. */
  save(defect: Defect, expectedVersion: number): Promise<boolean>;
}
