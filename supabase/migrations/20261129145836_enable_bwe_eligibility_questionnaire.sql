begin;

alter table public.eligibility_questionnaire_answers
drop constraint eligibility_questionnaire_program_check;

alter table public.eligibility_questionnaire_answers
    add constraint eligibility_questionnaire_program_check
        check (program_code in ('BAT', 'BPT', 'BWE'));

commit;
