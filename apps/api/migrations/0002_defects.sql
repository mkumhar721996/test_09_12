-- Up
CREATE TABLE defects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  title text NOT NULL,
  description text NOT NULL,
  project text NOT NULL,
  component text NOT NULL,
  severity text NULL CHECK (severity IN ('Critical', 'Major', 'Minor', 'Trivial')),
  priority text NULL CHECK (priority IN ('High', 'Medium', 'Low')),
  reported_by text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX defects_tenant_id_idx ON defects (tenant_id, id);

-- Row-level security: a request sees only the tenant it set (ADR-0015).
ALTER TABLE defects ENABLE ROW LEVEL SECURITY;
ALTER TABLE defects FORCE ROW LEVEL SECURITY;
CREATE POLICY defects_tenant ON defects
  USING (tenant_id = current_setting('app.tenant_id', true)::uuid)
  WITH CHECK (tenant_id = current_setting('app.tenant_id', true)::uuid);

-- Down
-- DROP TABLE defects;
