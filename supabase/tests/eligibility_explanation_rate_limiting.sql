begin;

-- Isolate test records
truncate table public.eligibility_explanation_requests;

do $$
declare
v_user uuid := '00000000-0000-4000-8000-000000000001';
    v_other_user uuid := '00000000-0000-4000-8000-000000000002';
    v_result record;
    v_count bigint;
    v_case record;
begin
    -- Test all five quota boundaries
for v_case in
select *
from (
         values
             ('user_minute_limit', 5, interval '10 seconds', true),
             ('user_hourly_limit', 20, interval '10 minutes', true),
             ('user_daily_limit', 30, interval '2 hours', true),
             ('global_minute_limit', 12, interval '10 seconds', false),
             ('global_daily_limit', 400, interval '2 hours', false)
     ) as cases (
                 expected_reason,
                 quota_limit,
                 record_age,
                 applicant_specific
    )
    loop
        truncate table public.eligibility_explanation_requests;

-- Seed one request below the limit
insert into public.eligibility_explanation_requests (
    user_id,
    created_at
)
select
    case
        when v_case.applicant_specific then v_user
        else gen_random_uuid()
        end,
    clock_timestamp() - v_case.record_age
from generate_series(1, v_case.quota_limit - 1);

-- Allow the final available reservation
select *
into v_result
from public.consume_eligibility_explanation_quota(v_user);

if v_result.allowed is distinct from true
            or v_result.reason is not null
            or v_result.retry_after_seconds is distinct from 0
            or v_result.retry_available_at is not null then
            raise exception 'FAIL: % boundary allowance',
                v_case.expected_reason;
end if;

        -- Reject the next reservation
select *
into v_result
from public.consume_eligibility_explanation_quota(v_user);

if v_result.allowed is distinct from false
            or v_result.reason is distinct from v_case.expected_reason
            or v_result.retry_after_seconds is null
            or v_result.retry_after_seconds <= 0
            or v_result.retry_available_at is null
            or v_result.retry_available_at <= clock_timestamp() then
            raise exception 'FAIL: % rejection: %',
                v_case.expected_reason,
                row_to_json(v_result);
end if;

        -- Ensure rejected requests do not consume quota
select count(*)
into v_count
from public.eligibility_explanation_requests;

if v_count <> v_case.quota_limit then
            raise exception 'FAIL: % reservation count',
                v_case.expected_reason;
end if;

        raise notice 'PASS: % boundary and rejection',
            v_case.expected_reason;

        raise notice 'PASS: % retry metadata and reservation count',
            v_case.expected_reason;
end loop;

    -- Test applicant isolation
truncate table public.eligibility_explanation_requests;

insert into public.eligibility_explanation_requests (
    user_id,
    created_at
)
select
    v_user,
    clock_timestamp()
from generate_series(1, 5);

select *
into v_result
from public.consume_eligibility_explanation_quota(v_user);

if v_result.allowed is distinct from false
        or v_result.reason is distinct from 'user_minute_limit' then
        raise exception 'FAIL: applicant quota isolation';
end if;

select *
into v_result
from public.consume_eligibility_explanation_quota(v_other_user);

if v_result.allowed is distinct from true then
        raise exception 'FAIL: independent applicant quota';
end if;

    raise notice 'PASS: applicant isolation';

    -- Test quota recovery
truncate table public.eligibility_explanation_requests;

insert into public.eligibility_explanation_requests (
    user_id,
    created_at
)
select
    v_user,
    clock_timestamp() - interval '61 seconds'
from generate_series(1, 5);

select *
into v_result
from public.consume_eligibility_explanation_quota(v_user);

if v_result.allowed is distinct from true then
        raise exception 'FAIL: quota recovery';
end if;

    raise notice 'PASS: quota recovery';

    -- Test overlapping quota limits
truncate table public.eligibility_explanation_requests;

insert into public.eligibility_explanation_requests (
    user_id,
    created_at
)
select
    v_user,
    clock_timestamp() - interval '10 minutes'
from generate_series(1, 25);

insert into public.eligibility_explanation_requests (
    user_id,
    created_at
)
select
    v_user,
    clock_timestamp() - interval '10 seconds'
from generate_series(1, 5);

select *
into v_result
from public.consume_eligibility_explanation_quota(v_user);

if v_result.allowed is distinct from false
        or v_result.reason is distinct from 'user_daily_limit'
        or v_result.retry_after_seconds is null
        or v_result.retry_after_seconds < 82800
        or v_result.retry_after_seconds > 86400 then
        raise exception 'FAIL: overlapping quota limits';
end if;

    raise notice 'PASS: longest applicable cooldown';

    -- Test expired record cleanup
truncate table public.eligibility_explanation_requests;

insert into public.eligibility_explanation_requests (
    user_id,
    created_at
)
values
    (v_user, clock_timestamp() - interval '49 hours'),
    (v_user, clock_timestamp() - interval '47 hours');

select *
into v_result
from public.consume_eligibility_explanation_quota(v_user);

if v_result.allowed is distinct from true then
        raise exception 'FAIL: expired records affect quota';
end if;

select count(*)
into v_count
from public.eligibility_explanation_requests;

if v_count <> 2 then
        raise exception 'FAIL: expired record cleanup';
end if;

    if exists (
        select 1
        from public.eligibility_explanation_requests
        where created_at <= clock_timestamp() - interval '48 hours'
    ) then
        raise exception 'FAIL: expired records retained';
end if;

    raise notice 'PASS: 48-hour record cleanup';

    -- Test null applicant rejection
begin
        perform public.consume_eligibility_explanation_quota(null);

        raise exception 'FAIL: null applicant accepted';
exception
        when invalid_parameter_value then
            raise notice 'PASS: null applicant rejected';
end;

    -- Test RPC permissions
    if has_function_privilege(
        'anon',
        'public.consume_eligibility_explanation_quota(uuid)',
        'execute'
    ) then
        raise exception 'FAIL: anonymous RPC access';
end if;

    if has_function_privilege(
        'authenticated',
        'public.consume_eligibility_explanation_quota(uuid)',
        'execute'
    ) then
        raise exception 'FAIL: authenticated RPC access';
end if;

    if not has_function_privilege(
        'service_role',
        'public.consume_eligibility_explanation_quota(uuid)',
        'execute'
    ) then
        raise exception 'FAIL: service role RPC access';
end if;

    raise notice 'PASS: server-only RPC permissions';

    -- Test row level security
    if not exists (
        select 1
        from pg_class as c
        join pg_namespace as n
            on n.oid = c.relnamespace
        where n.nspname = 'public'
          and c.relname = 'eligibility_explanation_requests'
          and c.relrowsecurity = true
    ) then
        raise exception 'FAIL: row level security disabled';
end if;

    raise notice 'PASS: row level security enabled';

    raise notice 'ALL DATABASE QUOTA TESTS PASSED';
end;
$$;

rollback;
