-- Store document access quota reservations
create table public.document_access_requests (
    id bigint generated always as identity primary key,
    provider text not null,
    created_at timestamptz not null default now(),

    constraint document_access_requests_provider_check
        check (provider in ('str', 'jkm'))
);

-- Support provider quota checks and expired record cleanup
create index document_access_requests_provider_created_at_idx
    on public.document_access_requests (provider, created_at);

-- Prevent direct client access
alter table public.document_access_requests
    enable row level security;

revoke all on table public.document_access_requests
    from public, anon, authenticated;

-- Reserve document access quota atomically
create or replace function public.consume_document_access_quota(
    p_provider text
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
    v_provider_minute_count bigint;
    v_retry_at timestamptz;
    v_provider_lock integer;

    v_minute_limit constant integer := 120;
begin
    -- Validate the provider
    if p_provider is null
        or p_provider not in ('str', 'jkm') then

        raise exception 'Invalid document access provider'
            using errcode = '22023';
end if;

    -- Assign a separate lock to each provider
    v_provider_lock := case p_provider
        when 'str' then 1
        when 'jkm' then 2
end;

    -- Serialize quota reservations for the same provider
    perform pg_catalog.pg_advisory_xact_lock(
        721905,
        v_provider_lock
    );

    v_now := pg_catalog.clock_timestamp();

    -- Remove expired quota records
delete from public.document_access_requests as r
where r.provider = p_provider
  and r.created_at <= v_now - interval '1 minute';

-- Count requests within the rolling window
select count(*)
into v_provider_minute_count
from public.document_access_requests as r
where r.provider = p_provider
  and r.created_at > v_now - interval '1 minute';

-- Reject requests exceeding the provider quota
if v_provider_minute_count >= v_minute_limit then
select r.created_at + interval '1 minute'
into v_retry_at
from public.document_access_requests as r
where r.provider = p_provider
    and r.created_at > v_now - interval '1 minute'
order by r.created_at, r.id
offset (v_provider_minute_count - v_minute_limit)
    limit 1;

return query
select
    false,
    'provider_minute_limit'::text,
    greatest(
            1,
            ceil(
                    extract(epoch from (v_retry_at - v_now))
            )::integer
    ),
    v_retry_at;

return;
end if;

    -- Reserve quota before generating document access
insert into public.document_access_requests (
    provider,
    created_at
)
values (
    p_provider,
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
    public.consume_document_access_quota(text)
    from public, anon, authenticated;

grant execute on function
public.consume_document_access_quota(text)
    to service_role;
