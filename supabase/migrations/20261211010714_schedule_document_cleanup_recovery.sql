-- Enable scheduled jobs and asynchronous HTTP requests
create extension if not exists pg_cron
    with schema pg_catalog;

create extension if not exists pg_net
    with schema extensions;

grant usage on schema cron to postgres;

grant all privileges on all tables
    in schema cron to postgres;


-- Track cleanup retry attempts
alter table public.document_cleanup_reservations
    add column attempt_count integer not null default 0
        check (attempt_count >= 0),
    add column last_attempt_at timestamptz,
    add column next_attempt_at timestamptz
        not null default (now() + interval '5 minutes');


-- Support efficient retrieval of eligible cleanup reservations
create index if not exists document_cleanup_retry_idx
    on public.document_cleanup_reservations (
    next_attempt_at,
    created_at
    )
    where completed_at is null;


-- Schedule automatic document cleanup recovery
select cron.schedule(
        'recover-document-cleanup',
        '*/15 * * * *',
        $job$
            select net.http_post(
            url := (
                select decrypted_secret
                from vault.decrypted_secrets
                where name = 'document_cleanup_project_url'
                limit 1
            ) || '/functions/v1/recover-document-cleanup',

            headers := jsonb_build_object(
                'Content-Type', 'application/json',
                'X-Cleanup-Secret', (
                    select decrypted_secret
                    from vault.decrypted_secrets
                    where name = 'document_cleanup_secret'
                    limit 1
                )
            ),

            body := '{}'::jsonb,

            timeout_milliseconds := 120000
        )
        where exists (
            select 1
            from public.document_cleanup_reservations
            where completed_at is null
              and next_attempt_at <= now()
        );
$job$
);
