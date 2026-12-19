-- The legacy notice engine could mark notices verified from regex confidence alone.
-- Those records have no reviewer identity/timestamp. Preserve them, but return them
-- to the human-review queue so they cannot be treated as manually verified.
with downgraded as (
  update public.official_notices
  set status = 'review_required',
      review_reason = 'Legacy automated verification had no recorded human reviewer; re-check field-level evidence before publication.'
  where status = 'verified'
    and reviewed_at is null
    and reviewed_by is null
  returning id, confidence
)
insert into public.notice_review_queue(notice_id, priority, reason, state)
select id, 'high',
       'Legacy automated verification lacked a recorded human reviewer. Re-check official document and each extracted field.',
       'pending'
from downgraded
on conflict (notice_id) do nothing;

insert into public.notice_audit_log(notice_id, actor, action, after_data, note)
select n.id, 'system-authenticity-guard', 'legacy_auto_verification_review_required',
       jsonb_build_object('status', n.status, 'reviewed_at', n.reviewed_at, 'reviewed_by', n.reviewed_by),
       'Moved legacy automated-only verification back to human review; no notice or exam catalogue row was deleted.'
from public.official_notices n
where n.status = 'review_required'
  and n.review_reason like 'Legacy automated verification had no recorded human reviewer%'
  and not exists (
    select 1 from public.notice_audit_log a
    where a.notice_id = n.id and a.action = 'legacy_auto_verification_review_required'
  );
