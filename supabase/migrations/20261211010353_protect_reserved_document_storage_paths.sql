-- Prevent uploads to storage paths reserved for cleanup
create or replace function public.is_document_storage_path_available(
    p_storage_path text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
    if auth.uid() is null
        or p_storage_path is null
        or split_part(p_storage_path, '/', 1)
            is distinct from auth.uid()::text
    then
        return false;
end if;

    -- Serialize upload authorization and cleanup reservation
    perform pg_catalog.pg_advisory_xact_lock(
        pg_catalog.hashtextextended(p_storage_path, 0)
    );

return not exists (
                      select 1
                      from public.document_cleanup_reservations r
                      where r.storage_path = p_storage_path
                  );
end;
$$;

revoke all
    on function public.is_document_storage_path_available(text)
    from public, anon, authenticated;

grant execute
on function public.is_document_storage_path_available(text)
    to authenticated;


-- Replace the existing document upload policy
drop policy if exists "Users can upload own stored documents"
    on storage.objects;

create policy "Users can upload own stored documents"
    on storage.objects
    for insert
    to authenticated
    with check (
        bucket_id = 'user-documents'
        and (storage.foldername(name))[1] =
            (select auth.uid()::text)
        and public.is_document_storage_path_available(name)
    );


-- Improve pending cleanup retrieval
create index if not exists document_cleanup_pending_idx
    on public.document_cleanup_reservations (created_at)
    where completed_at is null;
