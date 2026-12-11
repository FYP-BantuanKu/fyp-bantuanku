-- Prevent direct modification of registered document metadata
revoke update, delete
    on table public.documents
    from public, anon, authenticated;

drop policy if exists "Users can update own documents"
    on public.documents;

drop policy if exists "Users can delete own documents"
    on public.documents;


-- Prevent direct modification and removal of private storage objects
-- New uploads and owner-scoped reads remain permitted
drop policy if exists "Users can update own stored documents"
    on storage.objects;

drop policy if exists "Users can delete own stored documents"
    on storage.objects;


-- Associate registered-document cleanup with the original document ID
-- Existing orphan cleanup reservations remain compatible
alter table public.document_cleanup_reservations
    add column document_id uuid;

create unique index document_cleanup_reservations_document_id_idx
    on public.document_cleanup_reservations (document_id)
    where document_id is not null;


-- Improve document association lookup performance
create index if not exists application_documents_document_id_idx
    on public.application_documents (document_id);


-- Atomically remove an unattached document and reserve storage cleanup
create or replace function public.reserve_registered_document_deletion(
    p_user_id uuid,
    p_document_id uuid
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
v_storage_path text;
    v_locked_storage_path text;
begin
    if p_user_id is null or p_document_id is null then
        raise exception 'Invalid document deletion request'
            using errcode = '22023';
end if;

    -- Recover an existing deletion reservation
    -- This supports retries after Storage API failures
select r.storage_path
into v_storage_path
from public.document_cleanup_reservations r
where r.document_id = p_document_id
  and r.user_id = p_user_id;

if found then
        return v_storage_path;
end if;

    -- Retrieve the document owned by the authenticated applicant
select d.storage_path
into v_storage_path
from public.documents d
         join public.profiles p
              on p.id = d.profile_id
where d.id = p_document_id
  and p.user_id = p_user_id;

if not found then
        -- Another deletion request may have completed concurrently
select r.storage_path
into v_storage_path
from public.document_cleanup_reservations r
where r.document_id = p_document_id
  and r.user_id = p_user_id;

if found then
            return v_storage_path;
end if;

        raise exception 'Document not found or access denied'
            using errcode = 'P0002';
end if;

    -- Verify the storage owner
    if split_part(v_storage_path, '/', 1)
        is distinct from p_user_id::text
    then
        raise exception 'Invalid document storage owner'
            using errcode = '42501';
end if;

    -- Serialize operations using the existing cleanup lock
    perform pg_catalog.pg_advisory_xact_lock(
        pg_catalog.hashtextextended(v_storage_path, 0)
    );

    -- Lock the document before checking application associations
select d.storage_path
into v_locked_storage_path
from public.documents d
         join public.profiles p
              on p.id = d.profile_id
where d.id = p_document_id
  and p.user_id = p_user_id
    for update of d;

if not found then
        -- Recover a concurrent deletion reservation
select r.storage_path
into v_storage_path
from public.document_cleanup_reservations r
where r.document_id = p_document_id
  and r.user_id = p_user_id;

if found then
            return v_storage_path;
end if;

        raise exception 'Document not found or access denied'
            using errcode = 'P0002';
end if;

    -- Reject unexpected storage path changes
    if v_locked_storage_path is distinct from v_storage_path then
        raise exception 'Document changed during deletion'
            using errcode = '40001';
end if;

    -- Never delete a document attached to an application
    if exists (
        select 1
        from public.application_documents ad
        where ad.document_id = p_document_id
    ) then
        raise exception 'Document is attached to an application'
            using errcode = '23503';
end if;

    -- Reserve the storage path before removing metadata
insert into public.document_cleanup_reservations (
    storage_path,
    user_id,
    document_id
)
values (
    v_storage_path,
    p_user_id,
    p_document_id
);

-- The foreign key provides additional association protection
delete from public.documents
where id = p_document_id;

if not found then
        raise exception 'Unable to remove document'
            using errcode = 'P0002';
end if;

return v_storage_path;
end;
$$;


-- Restrict deletion reservation to trusted backend services
revoke all
    on function public.reserve_registered_document_deletion(uuid, uuid)
    from public, anon, authenticated;

grant execute
on function public.reserve_registered_document_deletion(uuid, uuid)
    to service_role;

-- Protect supporting document selection against concurrent deletion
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
    v_expected_document_count integer;
    v_locked_document_count integer;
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
        raise exception
            'Supporting documents are locked by an external submission';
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

    -- Count unique requested documents
select count(distinct selected.document_id)
into v_expected_document_count
from unnest(p_document_ids) as selected(document_id);

-- Lock owned documents to prevent concurrent deletion
-- Acquire locks in a consistent order
perform d.id
    from public.documents d
    where d.id = any(p_document_ids)
      and d.profile_id = v_profile_id
    order by d.id
    for key share of d;

get diagnostics v_locked_document_count = row_count;

-- Reject missing, deleted or unauthorized documents
if v_locked_document_count <> v_expected_document_count then
        raise exception
            'A supporting document is missing or access is denied';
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

-- Preserve the existing RPC execution permissions
revoke all
    on function public.save_application_supporting_documents(uuid, uuid[])
    from public, anon, authenticated;

grant execute
on function public.save_application_supporting_documents(uuid, uuid[])
    to authenticated;
