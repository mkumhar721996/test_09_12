-- Up
CREATE TABLE defect_attachments (
  id uuid PRIMARY KEY,
  tenant_id uuid NOT NULL,
  defect_id uuid NOT NULL,
  file_name text NOT NULL,
  content_type text NOT NULL,
  size_bytes bigint NOT NULL CHECK (size_bytes > 0),
  content bytea NOT NULL,
  uploaded_by text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX defect_attachments_tenant_defect_idx ON defect_attachments (tenant_id, defect_id);

-- Row-level security: a request sees only the tenant it set (ADR-0015).
ALTER TABLE defect_attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE defect_attachments FORCE ROW LEVEL SECURITY;
CREATE POLICY defect_attachments_tenant ON defect_attachments
  USING (tenant_id = current_setting('app.tenant_id', true)::uuid)
  WITH CHECK (tenant_id = current_setting('app.tenant_id', true)::uuid);

-- Down
-- DROP TABLE defect_attachments;
