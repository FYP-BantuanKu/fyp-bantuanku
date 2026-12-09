begin;

-- Improve application lookup by applicant and program
create index if not exists idx_applications_profile_program
    on public.applications (profile_id, program_id);

-- Retrieve an existing application or create a permitted new draft
create or replace function public.get_or_create_application(
    p_program_id uuid
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
v_user_id uuid;
    v_profile_id uuid;
    v_program_code text;
    v_provider text;
    v_application_id uuid;
begin
    v_user_id := auth.uid();

    if v_user_id is null then
        raise exception 'Authentication required'
            using errcode = '42501';
end if;

    -- Retrieve the authenticated applicant's profile
select p.id
into strict v_profile_id
from public.profiles p
where p.user_id = v_user_id;

-- Validate the requested active program
select upper(trim(ap.code))
into v_program_code
from public.aid_programs ap
where ap.id = p_program_id
  and ap.is_active = true;

if v_program_code is null
        or v_program_code not in (
            'STR', 'BA', 'BAT', 'BPT', 'BWE'
        )
    then
        raise exception 'Unsupported or inactive aid program'
            using errcode = '22023';
end if;

    v_provider := case
        when v_program_code = 'STR' then 'str'
        else 'jkm'
end;

    -- Serialize application creation for the same profile and program
    perform pg_catalog.pg_advisory_xact_lock(
        pg_catalog.hashtextextended(
            v_profile_id::text || ':' || p_program_id::text,
            0
        )
    );

    -- Retrieve an application that prevents reapplication
select a.id
into v_application_id
from public.applications a
         left join public.external_application_submissions eas
                   on eas.application_id = a.id
                       and eas.provider = v_provider
where a.profile_id = v_profile_id
  and a.program_id = p_program_id
  and not exists (
                     select 1
                     from public.external_application_submissions terminal
                     where terminal.application_id = a.id
                       and terminal.provider = v_provider
                       and terminal.submission_state = 'submitted'
                       and (
                         terminal.provider_status = 'rejected'
                             or (
                             v_provider = 'jkm'
                                 and terminal.provider_status = 'cancelled'
                             )
                         )
                 )
order by
    case
        when eas.submission_state = 'submitted'
            or a.status = 'simulated_submitted'
            then 0
        when eas.submission_state in ('pending', 'unknown')
            then 1
        else 2
        end,
    a.created_at desc,
    a.id desc
    limit 1;

-- Resume or view the existing application
if v_application_id is not null then
        return v_application_id;
end if;

    -- Create a first-time application or permitted reapplication
insert into public.applications (
    profile_id,
    program_id
)
values (
    v_profile_id,
    p_program_id
)
    returning id into v_application_id;

return v_application_id;
end;
$$;

-- Restrict RPC execution
revoke all
    on function public.get_or_create_application(uuid)
    from public, anon, authenticated;

grant execute
on function public.get_or_create_application(uuid)
    to authenticated;

-- Prevent applicants from bypassing the RPC
revoke insert
    on table public.applications
    from public, anon, authenticated;

revoke insert (profile_id, program_id)
    on table public.applications
    from public, anon, authenticated;

drop policy if exists "Users can create own applications"
    on public.applications;

comment on function public.get_or_create_application(uuid)
is 'Returns an existing non-terminal application or creates a new application when reapplication is permitted.';

-- Prevent duplicate submissions across applications
-- belonging to the same applicant and program
create or replace function public.claim_external_submission(
    p_application_id uuid,
    p_provider text
)
returns setof public.external_application_submissions
language plpgsql
security invoker
set search_path = ''
as $$
declare
v_profile_id uuid;
    v_program_id uuid;
    v_program_code text;
    v_expected_provider text;
begin
    if p_provider is null
        or p_provider not in ('str', 'jkm')
    then
        raise exception 'Invalid external provider';
end if;

    -- Retrieve application identity
select
    a.profile_id,
    a.program_id,
    upper(trim(ap.code))
into
    v_profile_id,
    v_program_id,
    v_program_code
from public.applications a
         join public.aid_programs ap
              on ap.id = a.program_id
where a.id = p_application_id;

if not found then
        raise exception 'Application not found';
end if;

    -- Validate the application provider
    v_expected_provider := case
        when v_program_code = 'STR' then 'str'
        when v_program_code in ('BA', 'BAT', 'BPT', 'BWE')
            then 'jkm'
        else null
end;

    if v_expected_provider is distinct from p_provider then
        raise exception 'Application provider does not match'
            using errcode = '22023';
end if;

    -- Use the same lock as application creation
    perform pg_catalog.pg_advisory_xact_lock(
        pg_catalog.hashtextextended(
            v_profile_id::text || ':' || v_program_id::text,
            0
        )
    );

    -- Preserve serialization with application draft saves
    perform a.id
    from public.applications a
    where a.id = p_application_id
    for update of a;

if not found then
        raise exception 'Application not found';
end if;

    -- Preserve existing submission and recovery behaviour
    if exists (
        select 1
        from public.external_application_submissions eas
        where eas.application_id = p_application_id
          and eas.provider = p_provider
          and eas.submission_state in (
              'pending',
              'unknown',
              'submitted'
          )
    ) then
        return;
end if;

    -- Prevent another submission while an existing
    -- application has a blocking external submission
    if exists (
        select 1
        from public.applications a
        left join public.external_application_submissions eas
            on eas.application_id = a.id
            and eas.provider = p_provider
        where a.profile_id = v_profile_id
          and a.program_id = v_program_id
          and a.id <> p_application_id
          and (
              a.status = 'simulated_submitted'
              or eas.submission_state in (
                  'pending',
                  'unknown',
                  'submitted'
              )
          )
          and not exists (
              select 1
              from public.external_application_submissions terminal
              where terminal.application_id = a.id
                and terminal.provider = p_provider
                and terminal.submission_state = 'submitted'
                and (
                    terminal.provider_status = 'rejected'
                    or (
                        p_provider = 'jkm'
                        and terminal.provider_status = 'cancelled'
                    )
                )
          )
    ) then
        raise exception
            'Another application for this program already exists.'
            using errcode = '23505';
end if;

    -- Atomically claim a new or previously failed submission
return query
    insert into public.external_application_submissions (
            application_id,
            provider,
            external_application_id,
            submission_state
        )
        values (
            p_application_id,
            p_provider,
            p_application_id::text,
            'pending'
        )
        on conflict on constraint unique_application_provider
        do update
    set
        submission_state = 'pending',
    updated_at = now()
where public.external_application_submissions.submission_state =
    'failed'
    and public.external_application_submissions.external_application_id =
    excluded.external_application_id
    returning *;
end;
$$;

revoke all
    on function public.claim_external_submission(uuid, text)
    from public, anon, authenticated;

grant execute
on function public.claim_external_submission(uuid, text)
    to service_role;

commit;
