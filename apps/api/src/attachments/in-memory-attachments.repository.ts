import { randomUUID } from 'node:crypto';
import {
  AttachmentRecord,
  AttachmentsRepository,
  InsertResult,
  NewAttachment,
} from './attachments.repository';

interface StoredAttachment extends AttachmentRecord {
  tenantId: string;
  defectId: string;
  content: Buffer;
}

export class InMemoryAttachmentsRepository implements AttachmentsRepository {
  private rows: StoredAttachment[] = [];

  private scoped(tenantId: string, defectId: string): StoredAttachment[] {
    return this.rows.filter((r) => r.tenantId === tenantId && r.defectId === defectId);
  }

  private toRecord({ id, fileName, sizeBytes, uploadedBy, createdAt }: StoredAttachment): AttachmentRecord {
    return { id, fileName, sizeBytes, uploadedBy, createdAt };
  }

  async list(tenantId: string, defectId: string): Promise<AttachmentRecord[]> {
    return this.scoped(tenantId, defectId).map((r) => this.toRecord(r));
  }

  async totalBytes(tenantId: string, defectId: string): Promise<number> {
    return this.scoped(tenantId, defectId).reduce((sum, r) => sum + r.sizeBytes, 0);
  }

  async insertMany(
    tenantId: string,
    defectId: string,
    uploadedBy: string,
    files: NewAttachment[],
    select: (usedBytes: number) => number[],
  ): Promise<InsertResult> {
    const used = await this.totalBytes(tenantId, defectId);
    const stored = select(used).map((index): StoredAttachment => {
      const file = files[index];
      return {
        id: randomUUID(),
        tenantId,
        defectId,
        fileName: file.fileName,
        sizeBytes: file.content.length,
        uploadedBy,
        createdAt: new Date(),
        content: file.content,
      };
    });
    this.rows.push(...stored);
    return { attached: stored.map((r) => this.toRecord(r)) };
  }

  async removeAllForDefect(tenantId: string, defectId: string): Promise<void> {
    this.rows = this.rows.filter((r) => !(r.tenantId === tenantId && r.defectId === defectId));
  }

  async remove(tenantId: string, defectId: string, attachmentId: string): Promise<boolean> {
    const before = this.rows.length;
    this.rows = this.rows.filter(
      (r) => !(r.tenantId === tenantId && r.defectId === defectId && r.id === attachmentId),
    );
    return this.rows.length < before;
  }
}
