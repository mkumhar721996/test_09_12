create table organizations (
  id uuid primary key,
  name text not null,
  address text not null,
  admin_name text not null,
  created_by text not null,
  fundraising_consultant_id text null,
  created_at timestamptz not null default now()
);

-- ADR-0015: row-level security, with the request context set by the API before any query.
-- Missing settings evaluate to null, so a connection without context sees no rows.
alter table organizations enable row level security;
alter table organizations force row level security;

create policy organizations_select on organizations for select using (
  current_setting('app.role', true) = 'wfc_admin'
  or (
    current_setting('app.role', true) in ('org_admin', 'org_staff')
    and id::text = current_setting('app.org_id', true)
  )
  or (
    current_setting('app.role', true) = 'fundraising_consultant'
    and fundraising_consultant_id = current_setting('app.user_id', true)
  )
);

create policy organizations_insert on organizations for insert
  with check (current_setting('app.role', true) = 'wfc_admin');
