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

export interface DefectRepository {
  findById(id: string): Promise<Defect | null>;
}
