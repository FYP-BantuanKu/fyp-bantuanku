create or replace function public.save_application_supporting_documents(
    p_application_id uuid,
    p_document_ids uuid[]
)
returns void
language plpgsql
security definer
set search_path to ''
as $function$
declare
v_profile_id uuid;
    v_application_status text;
    v_program_code text;
begin
    if auth.uid() is null then
        raise exception 'Authentication required';
end if;

-- Lock the application before modifying supporting documents
select
    a.profile_id,
    a.status::text,
    upper(trim(ap.code))
into
    v_profile_id,
    v_application_status,
    v_program_code
from public.applications a
         join public.profiles p
              on p.id = a.profile_id
         join public.aid_programs ap
              on ap.id = a.program_id
where a.id = p_application_id
  and p.user_id = auth.uid()
    for update of a;

if not found then
        raise exception 'Application not found or access denied';
end if;

-- Validate the supported programme
if v_program_code not in (
    'STR',
    'BA',
    'BAT',
    'BPT',
    'BWE'
) then
    raise exception 'Unsupported application programme';
end if;

-- Verify that the application remains editable
if v_application_status not in (
    'draft',
    'in_progress',
    'ready_for_review'
) then
    raise exception 'Supporting documents cannot be modified';
end if;

if exists (
    select 1
    from public.external_application_submissions
    where application_id = p_application_id
        and submission_state in (
            'pending',
            'unknown',
            'submitted'
        )
) then
    raise exception 'Supporting documents are locked by an external submission';
end if;

-- Validate the document selection
if p_document_ids is null then
    raise exception 'Invalid supporting document selection';
end if;

if cardinality(p_document_ids) > 100 then
    raise exception 'Too many supporting documents';
end if;

if exists (
    select 1
    from unnest(p_document_ids) as selected(document_id)
    where selected.document_id is null
) then
    raise exception 'Invalid supporting document ID';
end if;

-- Verify document ownership
if exists (
    select 1
    from unnest(p_document_ids) as selected(document_id)
    where not exists (
        select 1
        from public.documents d
        where d.id = selected.document_id
            and d.profile_id = v_profile_id
    )
) then
    raise exception 'A supporting document is missing or access is denied';
end if;

-- Replace the existing document selection
delete from public.application_documents
where application_id = p_application_id;

insert into public.application_documents (
    application_id,
    document_id,
    requirement_type
)
select
    p_application_id,
    d.id,
    d.document_type
from public.documents d
where d.id = any(p_document_ids)
  and d.profile_id = v_profile_id
order by d.id;
end;
$function$;

-- Restrict RPC execution
revoke all on function
    public.save_application_supporting_documents(uuid, uuid[])
    from public, anon, authenticated;

grant execute on function
public.save_application_supporting_documents(uuid, uuid[])
to authenticated;

-- Prevent direct modification outside the designated RPC
revoke insert, update, delete
    on table public.application_documents
    from public, anon, authenticated;
