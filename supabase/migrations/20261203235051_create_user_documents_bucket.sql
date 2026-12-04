insert into storage.buckets (
    id,
    name,
    public,
    file_size_limit,
    allowed_mime_types
)
values (
    'user-documents',
    'user-documents',
    false,
    10485760,
    array[
        'application/pdf',
        'image/jpeg',
        'image/png'
        ]::text[]
)
    on conflict (id) do nothing;
