export const DEFECT_SEVERITIES = ['Critical', 'Major', 'Minor', 'Trivial'] as const;
export const DEFECT_PRIORITIES = ['High', 'Medium', 'Low'] as const;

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
}

export interface NewDefect {
  title: string;
  description: string;
  project: string;
  component: string;
  severity: string | null;
  priority: string | null;
}

export interface DefectRepository {
  findById(tenantId: string, id: string): Promise<Defect | null>;
  create(tenantId: string, reportedBy: string, input: NewDefect): Promise<Defect>;
}
