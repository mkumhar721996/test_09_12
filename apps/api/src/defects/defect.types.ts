export type Role = 'reporter' | 'developer' | 'qa_tester' | 'manager_admin';
export const SEVERITIES = ['Critical', 'Major', 'Minor', 'Trivial'] as const;
export const PRIORITIES = ['Critical', 'High', 'Medium', 'Low'] as const;
export type Severity = (typeof SEVERITIES)[number];
export type Priority = (typeof PRIORITIES)[number];

/** Only these roles may set or change severity and priority. */
export const RATING_ROLES: Role[] = ['qa_tester', 'manager_admin'];

export interface Defect {
  id: string;
  title: string;
  description: string;
  component: string;
  severity: Severity | null;
  priority: Priority | null;
  reporter: string;
  reportedAt: string;
  version: number;
}

export interface UpdateDefectInput {
  expectedVersion: number;
  title?: string;
  description?: string;
  component?: string;
  severity?: Severity | null;
  priority?: Priority | null;
}
