-- Up
CREATE TABLE defects (
  tenant_id uuid NOT NULL,
  id text NOT NULL,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  component text,
  severity text,
  priority text,
  project text NOT NULL,
  reporter text NOT NULL,
  reported_at timestamptz NOT NULL DEFAULT now(),
  -- Optimistic lock: a save succeeds only when it carries the stored version.
  version integer NOT NULL DEFAULT 1,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (tenant_id, id)
);

-- Row-level security: a request sees only the tenant it set (ADR-0015).
ALTER TABLE defects ENABLE ROW LEVEL SECURITY;
ALTER TABLE defects FORCE ROW LEVEL SECURITY;
CREATE POLICY defects_tenant ON defects
  USING (tenant_id = current_setting('app.tenant_id', true)::uuid)
  WITH CHECK (tenant_id = current_setting('app.tenant_id', true)::uuid);

-- Down
-- DROP TABLE defects;
