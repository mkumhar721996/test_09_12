create table organizations (
  id uuid primary key,
  name text not null,
  address text not null,
  admin_name text not null,
  created_by text not null,
  created_at timestamptz not null default now(),
  fundraising_consultant_id text null
);

create index organizations_fundraising_consultant_id_idx
  on organizations (fundraising_consultant_id);

-- ADR-0015: organizations is the tenant root, so its id is the tenant id.
-- Each request sets app.scope (all | organization | assigned), plus app.tenant_id
-- or app.consultant_id, in its transaction before querying; with none set, no rows match.
alter table organizations enable row level security;
alter table organizations force row level security;

create policy organizations_scope on organizations
  using (
    current_setting('app.scope', true) = 'all'
    or (current_setting('app.scope', true) = 'organization'
        and id::text = current_setting('app.tenant_id', true))
    or (current_setting('app.scope', true) = 'assigned'
        and fundraising_consultant_id = current_setting('app.consultant_id', true))
  );
