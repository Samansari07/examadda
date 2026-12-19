-- SarkariPrep Notice Intelligence Engine
-- Private operational data: all tables use RLS and have no public/authenticated policies.
create extension if not exists pgcrypto;

create table if not exists public.official_source_registry (
  id text primary key,
  organization text not null,
  category text not null,
  region text not null,
  primary_url text not null,
  alternate_urls jsonb not null default '[]'::jsonb,
  discovery_urls jsonb not null default '[]'::jsonb,
  scope text,
  source_type text not null default 'official_portal',
  trust_level text not null default 'official',
  health text not null default 'unknown' check (health in ('healthy','degraded','unreachable','blocked','redirected','retired','review','unknown')),
  last_checked_at timestamptz,
  last_success_at timestamptz,
  consecutive_failures integer not null default 0,
  last_error text,
  next_retry_at timestamptz,
  enabled boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.official_source_checks (
  id uuid primary key default gen_random_uuid(),
  source_id text not null references public.official_source_registry(id) on delete cascade,
  checked_at timestamptz not null default now(),
  requested_url text not null,
  final_url text,
  http_status integer,
  response_ms integer,
  content_type text,
  outcome text not null,
  error_code text,
  error_message text,
  attempt integer not null default 1,
  metadata jsonb not null default '{}'::jsonb
);
create index if not exists official_source_checks_source_time_idx on public.official_source_checks(source_id, checked_at desc);

create table if not exists public.official_notices (
  id uuid primary key default gen_random_uuid(),
  source_id text not null references public.official_source_registry(id),
  canonical_url text not null unique,
  title text not null,
  notice_type text not null default 'unknown',
  document_sha256 text,
  document_mime text,
  published_date date,
  extracted_text text,
  extracted_facts jsonb not null default '{}'::jsonb,
  confidence numeric(4,3) not null default 0,
  status text not null default 'detected' check (status in ('detected','review_required','verified','published','rejected','superseded')),
  review_reason text,
  discovered_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by text,
  reviewer_note text
);
create index if not exists official_notices_status_idx on public.official_notices(status, discovered_at desc);
create index if not exists official_notices_source_idx on public.official_notices(source_id, last_seen_at desc);
create index if not exists official_notices_hash_idx on public.official_notices(document_sha256);

create table if not exists public.notice_evidence (
  id uuid primary key default gen_random_uuid(),
  notice_id uuid not null references public.official_notices(id) on delete cascade,
  field_name text not null,
  field_value text not null,
  source_url text not null,
  document_sha256 text,
  page_number integer,
  snippet text not null,
  extraction_method text not null,
  confidence numeric(4,3) not null default 0,
  created_at timestamptz not null default now(),
  unique(notice_id, field_name, field_value, page_number)
);
create index if not exists notice_evidence_notice_idx on public.notice_evidence(notice_id);

create table if not exists public.notice_review_queue (
  id uuid primary key default gen_random_uuid(),
  notice_id uuid not null unique references public.official_notices(id) on delete cascade,
  priority text not null default 'normal' check (priority in ('low','normal','high','urgent')),
  reason text not null,
  state text not null default 'pending' check (state in ('pending','in_review','approved','rejected','needs_source')),
  assigned_to text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolution_note text
);
create index if not exists notice_review_queue_state_idx on public.notice_review_queue(state, priority, created_at);

create table if not exists public.notice_audit_log (
  id uuid primary key default gen_random_uuid(),
  notice_id uuid references public.official_notices(id) on delete set null,
  actor text not null,
  action text not null,
  before_data jsonb,
  after_data jsonb,
  note text,
  created_at timestamptz not null default now()
);
create index if not exists notice_audit_log_notice_idx on public.notice_audit_log(notice_id, created_at desc);

alter table public.official_source_registry enable row level security;
alter table public.official_source_checks enable row level security;
alter table public.official_notices enable row level security;
alter table public.notice_evidence enable row level security;
alter table public.notice_review_queue enable row level security;
alter table public.notice_audit_log enable row level security;

revoke all on public.official_source_registry, public.official_source_checks, public.official_notices, public.notice_evidence, public.notice_review_queue, public.notice_audit_log from anon, authenticated;
grant all on public.official_source_registry, public.official_source_checks, public.official_notices, public.notice_evidence, public.notice_review_queue, public.notice_audit_log to service_role;
