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
  /** Placeholder status values; the lifecycle epic owns the real ones. */
  status: string;
  assignee: string | null;
  /** ISO timestamp of the last change. */
  updatedAt: string;
}

export const STATUSES = ['Open', 'In progress', 'Resolved', 'Reopened', 'Closed'] as const;
export const PAGE_SIZE = 25;
/** Assignee filter value that selects defects with no assignee. */
export const UNASSIGNED = 'unassigned';
export const SORT_COLUMNS = [
  'id',
  'title',
  'project',
  'status',
  'severity',
  'priority',
  'assignee',
  'updatedAt',
] as const;
export type SortColumn = (typeof SORT_COLUMNS)[number];
export const FILTER_FIELDS = ['status', 'severity', 'priority', 'assignee', 'project'] as const;
export type FilterField = (typeof FILTER_FIELDS)[number];

export interface DefectListQuery {
  filters: Partial<Record<FilterField, string>>;
  sort: SortColumn;
  dir: 'asc' | 'desc';
  offset: number;
  limit: number;
}

export interface DefectPage {
  items: Defect[];
  total: number;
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
  /** One filtered, sorted page plus the total number of matches. */
  list(query: DefectListQuery): Promise<DefectPage>;
  /** Compare-and-set: writes only if the stored version equals expectedVersion; false when it does not. */
  save(defect: Defect, expectedVersion: number): Promise<boolean>;
}
