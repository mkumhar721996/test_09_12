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
  /** Human-readable id such as DEF-1071; `id` stays a UUID so attachment routes can use it. */
  displayId?: string;
  projectId?: string;
  /** `${user.sub}:${clientRequestId}`, so a repeated submit finds the defect it already logged. */
  requestKey?: string;
}

export interface CreateDefectInput {
  title: string;
  description: string;
  projectId: string;
  component: string;
  clientRequestId: string;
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
  /** Stores a new defect; when its requestKey already exists, returns the stored one with created false. */
  create(defect: Defect): Promise<{ defect: Defect; created: boolean }>;
  findByRequestKey(requestKey: string): Promise<Defect | null>;
  /** Newest first. */
  list(): Promise<Defect[]>;
  nextDisplayId(): Promise<string>;
}
