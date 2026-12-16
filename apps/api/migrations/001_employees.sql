-- Employees (tenant-owned, ADR-0015). Safe to re-run.
CREATE TABLE IF NOT EXISTS employees (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id       text NOT NULL,
  okta_subject    text NOT NULL,
  name            text NOT NULL,
  employee_number text NOT NULL,
  job_title       text NOT NULL,
  employment_type text NOT NULL,
  department      text NOT NULL,
  manager         text,
  start_date      date NOT NULL,
  location        text NOT NULL,
  work_email      text NOT NULL,
  phone           text NOT NULL DEFAULT '',
  personal_email  text NOT NULL DEFAULT '',
  address         text NOT NULL DEFAULT '',
  -- HR-only columns: never selected by self-service code.
  salary          numeric,
  bank_id         text,
  tax_id          text,
  UNIQUE (tenant_id, okta_subject)
);

ALTER TABLE employees ENABLE ROW LEVEL SECURITY;
-- FORCE applies the policy to the table owner too. The API must still connect
-- as a non-superuser role (superusers and BYPASSRLS roles ignore RLS).
ALTER TABLE employees FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS employees_tenant_isolation ON employees;
CREATE POLICY employees_tenant_isolation ON employees
  USING (tenant_id = current_setting('app.tenant_id', true))
  WITH CHECK (tenant_id = current_setting('app.tenant_id', true));

-- Down: DROP TABLE employees;
