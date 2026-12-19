-- Atomic human review: publish only when source-matched evidence exists.
create or replace function public.resolve_notice_review(p_review_id uuid,p_decision text,p_note text default null)
returns jsonb language plpgsql security definer set search_path=public
as $$
declare q public.notice_review_queue%rowtype; n public.official_notices%rowtype; evidence_count integer:=0; next_status text; next_state text; action_name text;
begin
 if p_decision not in ('approve','reject') then raise exception 'Invalid decision'; end if;
 select * into q from public.notice_review_queue where id=p_review_id for update;
 if not found then raise exception 'Review item not found'; end if;
 if q.state not in ('pending','in_review') then raise exception 'Review item already resolved'; end if;
 select * into n from public.official_notices where id=q.notice_id for update;
 if not found then raise exception 'Notice not found'; end if;
 if p_decision='approve' then
   select count(*) into evidence_count from public.notice_evidence where notice_id=n.id and length(trim(snippet))>=20 and source_url=n.canonical_url;
   if evidence_count<1 or coalesce(n.document_sha256,'')='' then raise exception 'Cannot publish: document hash and source-matched evidence snippet required'; end if;
   next_status:='published'; next_state:='approved'; action_name:='human_approved_and_published';
 else
   next_status:='rejected'; next_state:='rejected'; action_name:='human_rejected';
 end if;
 update public.notice_review_queue set state=next_state,resolved_at=now(),updated_at=now(),resolution_note=nullif(left(coalesce(p_note,''),2000),'') where id=p_review_id;
 update public.official_notices set status=next_status,reviewed_at=now(),reviewed_by='notice-review-admin',reviewer_note=nullif(left(coalesce(p_note,''),2000),'') where id=n.id;
 insert into public.notice_audit_log(notice_id,actor,action,before_data,after_data,note)
 values(n.id,'notice-review-admin',action_name,jsonb_build_object('status',n.status),jsonb_build_object('status',next_status,'review_id',p_review_id),nullif(left(coalesce(p_note,''),2000),''));
 return jsonb_build_object('success',true,'status',next_status,'evidence_count',evidence_count);
end; $$;
revoke all on function public.resolve_notice_review(uuid,text,text) from public,anon,authenticated;
grant execute on function public.resolve_notice_review(uuid,text,text) to service_role;
