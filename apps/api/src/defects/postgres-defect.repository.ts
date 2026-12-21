import { Pool, PoolClient } from 'pg';
import { Defect, DefectAttachment, DefectRepository } from './defect.types';

interface DefectRow {
  id: string;
  title: string;
  description: string;
  component: string | null;
  severity: string | null;
  priority: string | null;
  project: string;
  reporter: string;
  reported_at: Date;
  version: number;
}

interface AttachmentRow {
  id: string;
  file_name: string;
  content_type: string;
  size_bytes: string;
}

export class PostgresDefectRepository implements DefectRepository {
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

  findById(tenantId: string, id: string): Promise<Defect | null> {
    return this.inTenant(tenantId, async (client) => {
      const { rows } = await client.query<DefectRow>(
        `SELECT id, title, description, component, severity, priority, project, reporter, reported_at, version
           FROM defects WHERE id = $1`,
        [id],
      );
      if (rows.length === 0) return null;
      // Metadata only: the stored bytes are never read here.
      const attachments = await client.query<AttachmentRow>(
        `SELECT id, file_name, content_type, size_bytes
           FROM defect_attachments WHERE defect_id = $1 ORDER BY created_at, id`,
        [id],
      );
      return toDefect(rows[0], attachments.rows.map(toAttachment));
    });
  }

  save(tenantId: string, defect: Defect, expectedVersion: number): Promise<boolean> {
    return this.inTenant(tenantId, async (client) => {
      const { rowCount } = await client.query(
        `UPDATE defects
            SET title = $4, description = $5, component = $6, severity = $7, priority = $8,
                version = version + 1, updated_at = now()
          WHERE tenant_id = $1 AND id = $2 AND version = $3`,
        [tenantId, defect.id, expectedVersion, defect.title, defect.description, defect.component, defect.severity, defect.priority],
      );
      return rowCount === 1;
    });
  }
}

const toAttachment = (row: AttachmentRow): DefectAttachment => ({
  id: row.id,
  fileName: row.file_name,
  contentType: row.content_type,
  sizeBytes: Number(row.size_bytes),
});

const toDefect = (row: DefectRow, attachments: DefectAttachment[]): Defect => ({
  id: row.id,
  title: row.title,
  description: row.description,
  component: row.component,
  severity: row.severity,
  priority: row.priority,
  project: row.project,
  reporter: row.reporter,
  reportedAt: row.reported_at.toISOString(),
  version: row.version,
  attachments,
});
