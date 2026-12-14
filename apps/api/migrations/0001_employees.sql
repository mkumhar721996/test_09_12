-- Minimal employee storage for the manager's "My team" view (reads only what that view needs).
create table if not exists employees (
  id uuid primary key,
  tenant_id uuid not null,
  full_name text not null,
  job_title text not null,
  employment_type text not null,
  manager_id uuid null references employees(id),
  left_at timestamptz null,
  okta_subject text null unique
);

create index if not exists employees_tenant_manager_idx on employees (tenant_id, manager_id);

-- ADR-0015: every tenant-owned table has row-level security keyed on app.tenant_id.
alter table employees enable row level security;
alter table employees force row level security;
drop policy if exists employees_tenant_isolation on employees;
create policy employees_tenant_isolation on employees
  using (tenant_id = current_setting('app.tenant_id')::uuid);
