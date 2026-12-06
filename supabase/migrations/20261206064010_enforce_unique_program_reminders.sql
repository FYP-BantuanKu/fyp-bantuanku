create unique index idx_reminders_unique_program
    on public.reminders (profile_id, program_id)
    where program_id is not null
    and application_id is null
    and is_completed = false;
