import { NotFoundException } from '@nestjs/common';
import { Pool, PoolClient } from 'pg';
import {
  AttachmentRecord,
  AttachmentsRepository,
  InsertResult,
  NewAttachment,
} from './attachments.repository';

interface AttachmentRow {
  id: string;
  file_name: string;
  content_type: string;
  size_bytes: string;
  uploaded_by: string;
  created_at: Date;
}

const COLUMNS = 'id, file_name, content_type, size_bytes, uploaded_by, created_at';

function toRecord(row: AttachmentRow): AttachmentRecord {
  return {
    id: row.id,
    fileName: row.file_name,
    contentType: row.content_type,
    sizeBytes: Number(row.size_bytes),
    uploadedBy: row.uploaded_by,
    createdAt: row.created_at,
  };
}

export class PostgresAttachmentsRepository implements AttachmentsRepository {
  constructor(private readonly pool: Pool) {}

  /** Runs `work` in a transaction with the tenant set for row-level security (ADR-0015). */
  private async inTenant<T>(tenantId: string, work: (client: PoolClient) => Promise<T>): Promise<T> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      await client.query("SELECT set_config('app.tenant_id', $1, true)", [tenantId]);
      const result = await work(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  list(tenantId: string, defectId: string): Promise<AttachmentRecord[]> {
    return this.inTenant(tenantId, async (client) => {
      const { rows } = await client.query<AttachmentRow>(
        `SELECT ${COLUMNS} FROM defect_attachments WHERE defect_id = $1 ORDER BY created_at, id`,
        [defectId],
      );
      return rows.map(toRecord);
    });
  }

  totalBytes(tenantId: string, defectId: string): Promise<number> {
    return this.inTenant(tenantId, (client) => this.sumBytes(client, defectId));
  }

  insertMany(
    tenantId: string,
    defectId: string,
    uploadedBy: string,
    files: NewAttachment[],
    select: (usedBytes: number) => number[],
  ): Promise<InsertResult> {
    return this.inTenant(tenantId, async (client) => {
      try {
        return await this.insertAll(client, tenantId, defectId, uploadedBy, files, select);
      } catch (error) {
        // 23503: the (tenant, defect) foreign key found no such defect.
        if ((error as { code?: string }).code === '23503') throw new NotFoundException('Defect not found.');
        throw error;
      }
    });
  }

  private async insertAll(
    client: PoolClient,
    tenantId: string,
    defectId: string,
    uploadedBy: string,
    files: NewAttachment[],
    select: (usedBytes: number) => number[],
  ): Promise<InsertResult> {
    // Serialise uploads to one defect so the per-defect total cannot be passed twice.
    await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', [`${tenantId}:${defectId}`]);
    const used = await this.sumBytes(client, defectId);
    const attached: AttachmentRecord[] = [];
    for (const index of select(used)) {
      const file = files[index];
      const { rows } = await client.query<AttachmentRow>(
        `INSERT INTO defect_attachments
           (id, tenant_id, defect_id, file_name, content_type, size_bytes, content, uploaded_by)
         VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, $6, $7)
         RETURNING ${COLUMNS}`,
        [tenantId, defectId, file.fileName, file.contentType, file.content.length, file.content, uploadedBy],
      );
      attached.push(toRecord(rows[0]));
    }
    return { attached };
  }

  remove(tenantId: string, defectId: string, attachmentId: string): Promise<boolean> {
    return this.inTenant(tenantId, async (client) => {
      const { rowCount } = await client.query(
        'DELETE FROM defect_attachments WHERE defect_id = $1 AND id = $2',
        [defectId, attachmentId],
      );
      return (rowCount ?? 0) > 0;
    });
  }

  private async sumBytes(client: PoolClient, defectId: string): Promise<number> {
    const { rows } = await client.query<{ total: string }>(
      'SELECT COALESCE(SUM(size_bytes), 0) AS total FROM defect_attachments WHERE defect_id = $1',
      [defectId],
    );
    return Number(rows[0].total);
  }
}
