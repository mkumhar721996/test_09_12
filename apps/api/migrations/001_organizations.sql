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
