-- Up
-- The projects and components a defect can be reported against. Rows are written by the
-- project/component management story; this story only reads them.
CREATE TABLE project_components (
  tenant_id uuid NOT NULL,
  project text NOT NULL,
  component text NOT NULL,
  PRIMARY KEY (tenant_id, project, component)
);

-- Row-level security: a request sees only the tenant it set (ADR-0015).
ALTER TABLE project_components ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_components FORCE ROW LEVEL SECURITY;
CREATE POLICY project_components_tenant ON project_components
  USING (tenant_id = current_setting('app.tenant_id', true)::uuid)
  WITH CHECK (tenant_id = current_setting('app.tenant_id', true)::uuid);

-- Down
-- DROP TABLE project_components;
