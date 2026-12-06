-- Validate personal program reminder dates
create or replace function public.validate_program_reminder_date_range()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
current_time_value timestamptz := statement_timestamp();
    maximum_date timestamptz;
begin
    -- Ignore application-related and completed reminders
    if new.program_id is null
        or new.application_id is not null
        or new.is_completed = true
    then
        return new;
end if;

    -- Ignore updates that do not change the reminder schedule
    if tg_op = 'UPDATE' then
        if new.reminder_at is not distinct from old.reminder_at
            and new.program_id is not distinct from old.program_id
            and new.application_id is not distinct from old.application_id
            and new.is_completed is not distinct from old.is_completed
        then
            return new;
end if;
end if;

    -- Calculate the exclusive upper date boundary in Malaysia time
    maximum_date := (
        (current_time_value at time zone 'Asia/Kuala_Lumpur')::date
        + 15
    )::timestamp at time zone 'Asia/Kuala_Lumpur';

    if new.reminder_at <= current_time_value then
        raise exception 'Reminder date and time must be in the future.'
            using errcode = '23514';
end if;

    if new.reminder_at >= maximum_date then
        raise exception 'Reminder date must be within 14 calendar days.'
            using errcode = '23514';
end if;

return new;
end;
$$;

-- Enforce the date range when creating or updating reminders
create trigger validate_program_reminder_date_range
    before insert or update on public.reminders
    for each row
    execute function public.validate_program_reminder_date_range();
