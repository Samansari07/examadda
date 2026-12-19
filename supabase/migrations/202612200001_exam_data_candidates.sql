-- Evidence-backed exam data proposals. This table is private and never updates the public exam catalogue.
create table if not exists public.exam_data_candidates (
  id uuid primary key default gen_random_uuid(),
  notice_id uuid not null references public.official_notices(id) on delete cascade,
  exam_id uuid not null references public.exams(id) on delete cascade,
  candidate_data jsonb not null default '{}'::jsonb,
  evidence jsonb not null default '[]'::jsonb,
  confidence numeric(4,3) not null default 0,
  matching_rule text not null,
  review_state text not null default 'pending_review'
    check (review_state in ('pending_review','approved','rejected','applied')),
  review_reason text not null,
  reviewed_at timestamptz,
  reviewed_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(notice_id, exam_id)
);
create index if not exists exam_data_candidates_review_idx
  on public.exam_data_candidates(review_state, confidence desc, created_at desc);
create index if not exists exam_data_candidates_exam_idx
  on public.exam_data_candidates(exam_id, created_at desc);
alter table public.exam_data_candidates enable row level security;
revoke all on public.exam_data_candidates from anon, authenticated;
grant all on public.exam_data_candidates to service_role;
