-- Row Level Security: a user can only see and change rows where user_id = their auth uid.
do $$
declare t text;
begin
  foreach t in array array[
    'learning_months','learning_topics','daily_logs','dsa_problems','revision_schedules','projects',
    'project_tasks','weekly_assessments','interview_questions','mock_interviews','job_applications',
    'company_preferences','user_achievements','study_goals','timetable_slots','timetable_completions',
    'notification_preferences'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "owner_all" on public.%I for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
  end loop;
end $$;

alter table public.profiles enable row level security;
create policy "own_profile_select" on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy "own_profile_update" on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
create policy "own_profile_delete" on public.profiles for delete to authenticated using ((select auth.uid()) = id);

-- Achievement definitions are shared read-only reference data.
alter table public.achievements enable row level security;
create policy "achievements_read" on public.achievements for select to authenticated using (true);

-- Child rows must reference a parent owned by the same user (prevents cross-user foreign keys).
create or replace function public.assert_same_owner() returns trigger
language plpgsql as $$
declare parent_owner uuid;
begin
  if tg_table_name = 'learning_topics' then select user_id into parent_owner from public.learning_months where id = new.month_id;
  elsif tg_table_name = 'revision_schedules' then select user_id into parent_owner from public.dsa_problems where id = new.problem_id;
  elsif tg_table_name = 'project_tasks' then select user_id into parent_owner from public.projects where id = new.project_id;
  elsif tg_table_name = 'timetable_completions' then select user_id into parent_owner from public.timetable_slots where id = new.slot_id;
  end if;
  if parent_owner is distinct from new.user_id then
    raise exception 'parent record belongs to a different user';
  end if;
  return new;
end $$;
create trigger own_topics before insert or update on public.learning_topics for each row execute function public.assert_same_owner();
create trigger own_revisions before insert or update on public.revision_schedules for each row execute function public.assert_same_owner();
create trigger own_tasks before insert or update on public.project_tasks for each row execute function public.assert_same_owner();
create trigger own_completions before insert or update on public.timetable_completions for each row execute function public.assert_same_owner();
