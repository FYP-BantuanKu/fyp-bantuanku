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
