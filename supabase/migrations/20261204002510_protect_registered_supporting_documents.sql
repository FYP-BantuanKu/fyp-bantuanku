-- Prevent direct modification of registered document records
revoke update, delete
    on table public.documents
    from public, anon, authenticated;

-- Prevent applicants from overwriting stored documents
drop policy if exists "Users can update own stored documents"
on storage.objects;

-- Prevent applicants from deleting stored documents
drop policy if exists "Users can delete own stored documents"
on storage.objects;

-- Prevent application deletion from removing document associations
revoke delete
    on table public.applications
    from public, anon, authenticated;

drop policy if exists "Users can delete own applications"
on public.applications;
