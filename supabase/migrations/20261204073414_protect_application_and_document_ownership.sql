-- Prevent direct application modification
revoke update, insert
    on table public.applications
    from public, anon, authenticated;

-- Allow applicants to create applications using database defaults
grant insert (profile_id, program_id)
    on table public.applications
    to authenticated;

-- Remove the unused direct application update policy
drop policy if exists "Users can update own applications"
    on public.applications;

-- Prevent changes to profile ownership
create or replace function public.protect_profile_identity()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
    if current_user in ('authenticated', 'anon') then
        if new.id is distinct from old.id
            or new.user_id is distinct from old.user_id
        then
            raise exception 'Profile identity cannot be modified'
                using errcode = '42501';
end if;
end if;

return new;
end;
$$;

create trigger protect_profile_identity
    before update on public.profiles
    for each row
    execute function public.protect_profile_identity();

revoke execute
    on function public.protect_profile_identity()
    from public, anon, authenticated;

-- Validate registered document ownership and storage object
create or replace function public.validate_registered_document()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
v_user_id uuid;
begin
select p.user_id
into v_user_id
from public.profiles p
where p.id = new.profile_id;

if v_user_id is null then
        raise exception 'Document profile not found'
            using errcode = '23503';
end if;

-- Validate the storage owner
if split_part(new.storage_path, '/', 1)
    is distinct from v_user_id::text
then
    raise exception 'Invalid document storage owner'
        using errcode = '42501';
end if;

-- Validate the document type folder
if split_part(new.storage_path, '/', 2)
    is distinct from new.document_type::text
then
    raise exception 'Invalid document type folder'
        using errcode = '23514';
end if;

-- Validate the storage path structure
if cardinality(
    string_to_array(new.storage_path, '/')
) <> 3
    or split_part(new.storage_path, '/', 3) = ''
then
    raise exception 'Invalid document storage path'
        using errcode = '23514';
end if;

-- Ensure the uploaded storage object exists
if not exists (
    select 1
    from storage.objects o
    where o.bucket_id = 'user-documents'
        and o.name = new.storage_path
) then
    raise exception 'Document storage object not found'
        using errcode = '23503';
end if;

return new;
end;
$$;

create trigger validate_registered_document
    before insert or update on public.documents
    for each row
    execute function public.validate_registered_document();

revoke execute
    on function public.validate_registered_document()
    from public, anon, authenticated;
