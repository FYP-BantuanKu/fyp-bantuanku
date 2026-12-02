-- Store AI explanation quota reservations
create table public.eligibility_explanation_requests (
    id bigint generated always as identity primary key,
    user_id uuid not null,
    created_at timestamptz not null default now()
);

-- Support global quota checks and expired record cleanup
create index eligibility_explanation_requests_created_at_idx
    on public.eligibility_explanation_requests (created_at);

-- Support applicant-specific quota checks
create index eligibility_explanation_requests_user_created_at_idx
    on public.eligibility_explanation_requests (user_id, created_at);

-- Prevent direct applicant access
alter table public.eligibility_explanation_requests
    enable row level security;

revoke all on table public.eligibility_explanation_requests
    from public, anon, authenticated;

-- Reserve AI explanation quota atomically
create or replace function public.consume_eligibility_explanation_quota(
    p_user_id uuid
)
returns table (
    allowed boolean,
    reason text,
    retry_after_seconds integer,
    retry_available_at timestamptz
)
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
v_now timestamptz;

    v_global_minute_count bigint;
    v_global_day_count bigint;

    v_user_minute_count bigint;
    v_user_hour_count bigint;
    v_user_day_count bigint;

    v_candidate_retry_at timestamptz;
    v_retry_at timestamptz;
    v_reason text;
begin
    if p_user_id is null then
        raise exception 'User ID is required'
            using errcode = '22023';
end if;

    -- Serialize quota reservations across all applicants
    perform pg_catalog.pg_advisory_xact_lock(721904, 1);

    v_now := pg_catalog.clock_timestamp();

    -- Remove expired quota records
delete from public.eligibility_explanation_requests as r
where r.created_at <= v_now - interval '48 hours';

-- Count global requests
select
    count(*) filter (
            where r.created_at > v_now - interval '1 minute'
        ),
    count(*)
into
    v_global_minute_count,
    v_global_day_count
from public.eligibility_explanation_requests as r
where r.created_at > v_now - interval '24 hours';

-- Count applicant requests
select
    count(*) filter (
            where r.created_at > v_now - interval '1 minute'
        ),
    count(*) filter (
            where r.created_at > v_now - interval '1 hour'
        ),
    count(*)
into
    v_user_minute_count,
    v_user_hour_count,
    v_user_day_count
from public.eligibility_explanation_requests as r
where r.user_id = p_user_id
  and r.created_at > v_now - interval '24 hours';

-- Check global minute limit
if v_global_minute_count >= 12 then
select r.created_at + interval '1 minute'
into v_candidate_retry_at
from public.eligibility_explanation_requests as r
where r.created_at > v_now - interval '1 minute'
order by r.created_at, r.id
offset (v_global_minute_count - 12)
    limit 1;

v_retry_at := v_candidate_retry_at;
        v_reason := 'global_minute_limit';
end if;

    -- Check global daily limit
    if v_global_day_count >= 400 then
select r.created_at + interval '24 hours'
into v_candidate_retry_at
from public.eligibility_explanation_requests as r
where r.created_at > v_now - interval '24 hours'
order by r.created_at, r.id
offset (v_global_day_count - 400)
    limit 1;

if v_retry_at is null
            or v_candidate_retry_at > v_retry_at then

            v_retry_at := v_candidate_retry_at;
            v_reason := 'global_daily_limit';
end if;
end if;

    -- Check applicant minute limit
    if v_user_minute_count >= 5 then
select r.created_at + interval '1 minute'
into v_candidate_retry_at
from public.eligibility_explanation_requests as r
where r.user_id = p_user_id
    and r.created_at > v_now - interval '1 minute'
order by r.created_at, r.id
offset (v_user_minute_count - 5)
    limit 1;

if v_retry_at is null
            or v_candidate_retry_at > v_retry_at then

            v_retry_at := v_candidate_retry_at;
            v_reason := 'user_minute_limit';
end if;
end if;

    -- Check applicant hourly limit
    if v_user_hour_count >= 20 then
select r.created_at + interval '1 hour'
into v_candidate_retry_at
from public.eligibility_explanation_requests as r
where r.user_id = p_user_id
    and r.created_at > v_now - interval '1 hour'
order by r.created_at, r.id
offset (v_user_hour_count - 20)
    limit 1;

if v_retry_at is null
            or v_candidate_retry_at > v_retry_at then

            v_retry_at := v_candidate_retry_at;
            v_reason := 'user_hourly_limit';
end if;
end if;

    -- Check applicant daily limit
    if v_user_day_count >= 30 then
select r.created_at + interval '24 hours'
into v_candidate_retry_at
from public.eligibility_explanation_requests as r
where r.user_id = p_user_id
    and r.created_at > v_now - interval '24 hours'
order by r.created_at, r.id
offset (v_user_day_count - 30)
    limit 1;

if v_retry_at is null
            or v_candidate_retry_at > v_retry_at then

            v_retry_at := v_candidate_retry_at;
            v_reason := 'user_daily_limit';
end if;
end if;

    -- Reject requests exceeding any quota
    if v_retry_at is not null then
        return query
select
    false,
    v_reason,
    greatest(
            1,
            ceil(
                    extract(epoch from (v_retry_at - v_now))
            )::integer
    ),
    v_retry_at;

return;
end if;

    -- Reserve quota before contacting Gemini
insert into public.eligibility_explanation_requests (
    user_id,
    created_at
)
values (
    p_user_id,
    v_now
);

return query
select
    true,
    null::text,
    0,
    null::timestamptz;
end;
$$;

-- Restrict quota reservation to the server
revoke all on function
    public.consume_eligibility_explanation_quota(uuid)
    from public, anon, authenticated;

grant execute on function
public.consume_eligibility_explanation_quota(uuid)
    to service_role;
