-- Track storage paths reserved for orphan cleanup
create table public.document_cleanup_reservations (
    storage_path text primary key,
    user_id uuid not null,
    created_at timestamptz not null default now(),
    completed_at timestamptz
);

alter table public.document_cleanup_reservations
    enable row level security;

revoke all
    on table public.document_cleanup_reservations
    from public, anon, authenticated;

grant select, insert, update
    on table public.document_cleanup_reservations
    to service_role;

-- Reserve an unregistered storage object for cleanup
create or replace function public.reserve_orphan_document_cleanup(
    p_user_id uuid,
    p_storage_path text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
    -- Validate storage ownership
    if p_user_id is null
        or p_storage_path is null
        or split_part(p_storage_path, '/', 1)
            is distinct from p_user_id::text
        or cardinality(
            string_to_array(p_storage_path, '/')
        ) <> 3
        or split_part(p_storage_path, '/', 2) = ''
        or split_part(p_storage_path, '/', 3) = ''
    then
        raise exception 'Invalid storage path'
            using errcode = '42501';
end if;

    -- Serialize registration and cleanup for the same path
    perform pg_catalog.pg_advisory_xact_lock(
        pg_catalog.hashtextextended(p_storage_path, 0)
    );

    -- Never remove registered documents
    if exists (
        select 1
        from public.documents d
        where d.storage_path = p_storage_path
    ) then
        return false;
end if;

    -- Reserve the path before calling the Storage API
insert into public.document_cleanup_reservations (
    storage_path,
    user_id
)
values (
    p_storage_path,
    p_user_id
)
    on conflict (storage_path) do nothing;

return true;
end;
$$;

revoke all
    on function public.reserve_orphan_document_cleanup(uuid, text)
    from public, anon, authenticated;

grant execute
on function public.reserve_orphan_document_cleanup(uuid, text)
    to service_role;

-- Prevent registration of storage paths reserved for cleanup
create or replace function public.prevent_reserved_document_registration()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
    -- Use the same lock as the cleanup reservation function
    perform pg_catalog.pg_advisory_xact_lock(
        pg_catalog.hashtextextended(new.storage_path, 0)
    );

    if exists (
        select 1
        from public.document_cleanup_reservations r
        where r.storage_path = new.storage_path
    ) then
        raise exception 'Document storage path is reserved for cleanup'
            using errcode = '23514';
end if;

return new;
end;
$$;

create trigger prevent_reserved_document_registration
    before insert or update of storage_path
on public.documents
    for each row
    execute function public.prevent_reserved_document_registration();

revoke execute
    on function public.prevent_reserved_document_registration()
    from public, anon, authenticated;
