import { Pool } from 'pg';
import { Defect, DefectAttachment, DefectRepository, NewDefect } from './defect.types';
import { inTenant } from './in-tenant';

interface DefectRow {
  id: string;
  title: string;
  description: string;
  project: string;
  component: string;
  severity: string | null;
  priority: string | null;
}

interface AttachmentRow {
  id: string;
  file_name: string;
  content_type: string;
  size_bytes: string;
}

const COLUMNS = 'id, title, description, project, component, severity, priority';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const toDefect = (row: DefectRow, attachments: DefectAttachment[]): Defect => ({
  id: row.id,
  title: row.title,
  description: row.description,
  project: row.project,
  component: row.component,
  severity: row.severity,
  priority: row.priority,
  attachments,
});

export class PostgresDefectRepository implements DefectRepository {
  constructor(private readonly pool: Pool) {}

  async findById(tenantId: string, id: string): Promise<Defect | null> {
    // An id that is not a uuid cannot exist; asking the database would be a 500, not a miss.
    if (!UUID.test(id)) return null;
    return inTenant(this.pool, tenantId, async (client) => {
      const { rows } = await client.query<DefectRow>(`SELECT ${COLUMNS} FROM defects WHERE id = $1`, [id]);
      if (rows.length === 0) return null;
      const files = await client.query<AttachmentRow>(
        'SELECT id, file_name, content_type, size_bytes FROM defect_attachments WHERE defect_id = $1 ORDER BY created_at, id',
        [id],
      );
      return toDefect(
        rows[0],
        files.rows.map((f) => ({
          id: f.id,
          fileName: f.file_name,
          contentType: f.content_type,
          sizeBytes: Number(f.size_bytes),
        })),
      );
    });
  }

  create(tenantId: string, reportedBy: string, input: NewDefect): Promise<Defect> {
    return inTenant(this.pool, tenantId, async (client) => {
      const { rows } = await client.query<DefectRow>(
        `INSERT INTO defects (tenant_id, title, description, project, component, severity, priority, reported_by)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING ${COLUMNS}`,
        [
          tenantId,
          input.title,
          input.description,
          input.project,
          input.component,
          input.severity,
          input.priority,
          reportedBy,
        ],
      );
      return toDefect(rows[0], []);
    });
  }
}
