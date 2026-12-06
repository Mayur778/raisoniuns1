create type user_role as enum ('admin', 'cr', 'student');
create type account_status as enum ('pending', 'active', 'deactivated');

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  roll_number text unique not null,
  email text unique not null check (email = lower(trim(email))),
  role user_role not null default 'student',
  status account_status not null default 'pending',
  created_at timestamptz not null default now(),
  activated_at timestamptz
);

create table invitations (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles(id) on delete cascade,
  email text not null check (email = lower(trim(email))),
  token_hash text unique not null,
  expires_at timestamptz not null,
  used_at timestamptz,
  revoked_at timestamptz,
  created_by uuid references profiles(id),
  created_at timestamptz not null default now()
);

create table password_resets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  token_hash text unique not null,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create table email_log (
  id bigserial primary key,
  to_email text not null,
  kind text not null,
  provider_id text,
  status text not null,
  error text,
  created_at timestamptz not null default now()
);

create table sheets_sync_queue (
  id bigserial primary key,
  profile_id uuid references profiles(id) on delete cascade,
  attempts int not null default 0,
  last_error text,
  created_at timestamptz not null default now()
);

create table materials (
  id uuid primary key default gen_random_uuid(),
  subject text, unit text, title text not null, description text,
  file_path text, file_type text,
  uploaded_by uuid references profiles(id),
  created_at timestamptz not null default now()
);

create table diagrams (
  id uuid primary key default gen_random_uuid(),
  subject text, unit text, title text not null, file_path text,
  uploaded_by uuid references profiles(id),
  created_at timestamptz not null default now()
);

create table timetable_entries (
  id uuid primary key default gen_random_uuid(),
  day_of_week int check (day_of_week between 1 and 6),
  start_time time, end_time time,
  subject text,
  kind text check (kind in ('lecture', 'practical')),
  room text
);

create table notices (
  id uuid primary key default gen_random_uuid(),
  title text not null, body text,
  important boolean default false,
  author_id uuid references profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table activities (
  id uuid primary key default gen_random_uuid(),
  title text not null, description text, kind text,
  event_date date,
  author_id uuid references profiles(id),
  created_at timestamptz not null default now()
);

alter table profiles enable row level security;
alter table invitations enable row level security;
alter table password_resets enable row level security;
alter table email_log enable row level security;
alter table sheets_sync_queue enable row level security;
alter table materials enable row level security;
alter table diagrams enable row level security;
alter table timetable_entries enable row level security;
alter table notices enable row level security;
alter table activities enable row level security;
-- Policies are added in 002_rls.sql (Phase 1 continuation).
