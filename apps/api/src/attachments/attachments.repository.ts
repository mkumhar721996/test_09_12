export const ATTACHMENTS_REPOSITORY = Symbol('ATTACHMENTS_REPOSITORY');

export interface AttachmentRecord {
  id: string;
  fileName: string;
  sizeBytes: number;
  uploadedBy: string;
  createdAt: Date;
}

export interface NewAttachment {
  fileName: string;
  contentType: string;
  content: Buffer;
}

export interface InsertResult {
  attached: AttachmentRecord[];
}

/** Every method is scoped to one tenant (ADR-0015). */
export interface AttachmentsRepository {
  list(tenantId: string, defectId: string): Promise<AttachmentRecord[]>;
  totalBytes(tenantId: string, defectId: string): Promise<number>;
  /**
   * Reads the defect's used bytes and stores the files `select` picks in one
   * atomic step, so concurrent uploads cannot both pass the per-defect limit.
   */
  insertMany(
    tenantId: string,
    defectId: string,
    uploadedBy: string,
    files: NewAttachment[],
    select: (usedBytes: number) => number[],
  ): Promise<InsertResult>;
  /** Resolves false when no such attachment exists on the defect. */
  remove(tenantId: string, defectId: string, attachmentId: string): Promise<boolean>;
  /** Drops every attachment of a defect; used to undo an upload when the defect is not created. */
  removeAllForDefect(tenantId: string, defectId: string): Promise<void>;
}
