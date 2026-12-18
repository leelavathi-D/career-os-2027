-- Career OS 2027 – schema. Run in the Supabase SQL editor (or `supabase db push`).
-- Every user-owned table has user_id -> auth.users(id) and Row Level Security (see 0002_rls.sql).


-- ───────────── profiles ─────────────
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Learner',
  current_role_title text not null default 'Trainee Software Engineer',
  current_company text not null default 'YuppTV / Yupp Video Services',
  team text not null default 'Advanced Video Analytics',
  target_ctc_lpa numeric(6,2) not null default 12 check (target_ctc_lpa >= 0),
  target_roles text[] not null default array['Software Engineer','Backend Developer','Full-Stack Developer','AI Application Engineer','Forward Deployed Engineer (FDE)'],
  preferred_companies text[] not null default array['Deloitte','Thoughtworks'],
  prep_start date not null default date '2027-01-01',
  prep_end date not null default date '2027-06-30',
  created_at timestamptz not null default now()
);

-- ───────────── roadmap ─────────────
create table public.learning_months (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  year int not null check (year between 2000 and 2100),
  month_number int not null check (month_number between 1 and 12),
  title text not null check (char_length(title) between 1 and 120),
  goal text not null default '',
  unique (user_id, year, month_number)
);

create table public.learning_topics (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  month_id uuid not null references public.learning_months(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 200),
  description text not null default '',
  category text not null default 'General',
  difficulty text not null default 'Beginner' check (difficulty in ('Beginner','Intermediate','Advanced')),
  priority text not null default 'Medium' check (priority in ('High','Medium','Low')),
  status text not null default 'Not Started' check (status in ('Not Started','In Progress','Completed','Needs Revision')),
  start_date date,
  completion_date date,
  estimated_hours numeric(6,1) not null default 0 check (estimated_hours >= 0),
  actual_hours numeric(6,1) not null default 0 check (actual_hours >= 0),
  notes text not null default '',
  resources text[] not null default '{}',
  assignment text not null default '',
  interview_questions text not null default '',
  self_score int check (self_score between 0 and 10),
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index on public.learning_topics (user_id, month_id);
create index on public.learning_topics (user_id, status);

-- ───────────── daily logs ─────────────
create table public.daily_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  log_date date not null,
  start_time time,
  duration_minutes int not null default 0 check (duration_minutes between 0 and 1440),
  activities text[] not null default '{}',
  dsa_attempted int not null default 0 check (dsa_attempted >= 0),
  dsa_solved int not null default 0 check (dsa_solved >= 0),
  topics_studied text not null default '',
  coding_tasks_done int not null default 0 check (coding_tasks_done >= 0),
  notes text not null default '',
  challenges text not null default '',
  confidence int check (confidence between 1 and 5),
  completion_pct int not null default 0 check (completion_pct between 0 and 100),
  created_at timestamptz not null default now(),
  unique (user_id, log_date)
);
create index on public.daily_logs (user_id, log_date desc);

-- ───────────── DSA ─────────────
create table public.dsa_problems (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 200),
  platform text not null default 'LeetCode',
  url text not null default '',
  topic text not null default 'Arrays',
  difficulty text not null default 'Easy' check (difficulty in ('Easy','Medium','Hard')),
  attempt_date date not null,
  solved boolean not null default false,
  time_taken_minutes int check (time_taken_minutes >= 0),
  attempts int not null default 1 check (attempts >= 1),
  solution_notes text not null default '',
  optimal_approach text not null default '',
  time_complexity text not null default '',
  space_complexity text not null default '',
  revision_status text not null default 'Pending' check (revision_status in ('Pending','Scheduled','Mastered')),
  next_revision_date date,
  created_at timestamptz not null default now()
);
create index on public.dsa_problems (user_id, attempt_date desc);
create index on public.dsa_problems (user_id, topic);

create table public.revision_schedules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  problem_id uuid not null references public.dsa_problems(id) on delete cascade,
  due_date date not null,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.revision_schedules (user_id, due_date) where completed_at is null;

-- Spaced revision: when a problem becomes solved, schedule reviews after 1, 3, 7, 21 and 45 days.
create or replace function public.schedule_dsa_revisions() returns trigger
language plpgsql as $$
declare d int;
begin
  if new.solved and (tg_op = 'INSERT' or old.solved is distinct from true) then
    foreach d in array array[1,3,7,21,45] loop
      insert into public.revision_schedules(user_id, problem_id, due_date)
      values (new.user_id, new.id, new.attempt_date + d);
    end loop;
    update public.dsa_problems
      set revision_status = 'Scheduled', next_revision_date = new.attempt_date + 1
      where id = new.id;
  end if;
  return null;
end $$;
create trigger trg_dsa_revisions after insert or update of solved on public.dsa_problems
  for each row execute function public.schedule_dsa_revisions();

-- ───────────── projects ─────────────
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 160),
  description text not null default '',
  tech_stack text[] not null default '{}',
  status text not null default 'Not Started' check (status in ('Not Started','In Progress','Completed','On Hold')),
  repo_url text not null default '',
  live_url text not null default '',
  docs_links text[] not null default '{}',
  challenges text not null default '',
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table public.project_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  is_milestone boolean not null default false,
  done boolean not null default false,
  completed_at timestamptz,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index on public.project_tasks (user_id, project_id);

-- ───────────── weekly assessments ─────────────
create table public.weekly_assessments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  week_start date not null, -- Monday (IST)
  total_hours numeric(6,1) not null default 0,
  dsa_solved int not null default 0,
  topics_completed int not null default 0,
  project_tasks_done int not null default 0,
  days_studied int not null default 0,
  test_score numeric(5,1) check (test_score between 0 and 100),
  performance_score int not null default 0 check (performance_score between 0 and 100),
  strong_areas text not null default '',
  weak_areas text not null default '',
  missed_targets text not null default '',
  next_goals text not null default '',
  feedback text not null default '',
  created_at timestamptz not null default now(),
  unique (user_id, week_start)
);

-- ───────────── interview prep ─────────────
create table public.interview_questions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  category text not null default 'DSA',
  topic text not null default '',
  question text not null check (char_length(question) between 1 and 1000),
  difficulty text not null default 'Medium' check (difficulty in ('Easy','Medium','Hard')),
  my_answer text not null default '',
  correct_answer text not null default '',
  confidence int check (confidence between 1 and 5),
  readiness text not null default 'Not Ready' check (readiness in ('Not Ready','Partially Ready','Interview Ready')),
  revision_status text not null default 'Needs Revision' check (revision_status in ('Needs Revision','Revised','Mastered')),
  created_at timestamptz not null default now()
);
create index on public.interview_questions (user_id, category);

create table public.mock_interviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  interview_date date not null,
  role text not null default '',
  company text not null default '',
  technical_score numeric(3,1) check (technical_score between 0 and 10),
  communication_score numeric(3,1) check (communication_score between 0 and 10),
  feedback text not null default '',
  areas_to_improve text not null default '',
  created_at timestamptz not null default now()
);

-- ───────────── jobs ─────────────
create table public.job_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  company text not null check (char_length(company) between 1 and 160),
  job_title text not null check (char_length(job_title) between 1 and 200),
  job_url text not null default '',
  location text not null default '',
  required_experience text not null default '',
  required_skills text[] not null default '{}',
  expected_ctc_lpa numeric(6,2) check (expected_ctc_lpa >= 0),
  application_date date,
  status text not null default 'Interested' check (status in ('Interested','To Apply','Applied','Assessment','Technical Interview','HR Interview','Offer','Rejected','On Hold')),
  recruiter_contact text not null default '',
  interview_date date,
  interview_round text not null default '',
  feedback text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now()
);
create index on public.job_applications (user_id, status);

create table public.company_preferences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  company text not null check (char_length(company) between 1 and 160),
  preference text not null default 'Medium' check (preference in ('Dream','High','Medium','Low')),
  careers_url text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now(),
  unique (user_id, company)
);

-- ───────────── gamification ─────────────
create table public.achievements (
  key text primary key,
  title text not null,
  description text not null,
  icon text not null default 'award',
  xp int not null default 100
);

create table public.user_achievements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  achievement_key text not null references public.achievements(key) on delete cascade,
  earned_at timestamptz not null default now(),
  unique (user_id, achievement_key)
);

create table public.study_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  period text not null check (period in ('daily','weekly','monthly')),
  metric text not null check (metric in ('study_hours','dsa_solved','topics_completed','coding_tasks','revisions')),
  target numeric(8,2) not null check (target >= 0),
  unique (user_id, period, metric)
);

-- ───────────── timetable ─────────────
create table public.timetable_slots (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  day_type text not null check (day_type in ('weekday','weekend')),
  start_time time not null,
  end_time time not null,
  label text not null check (char_length(label) between 1 and 120),
  activity text not null default 'Learning',
  sort_order int not null default 0
);

create table public.timetable_completions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  slot_id uuid not null references public.timetable_slots(id) on delete cascade,
  done_date date not null,
  unique (slot_id, done_date)
);
create index on public.timetable_completions (user_id, done_date);

-- ───────────── notifications ─────────────
create table public.notification_preferences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null check (kind in ('daily_study','dsa_practice','revision','weekly_assessment','monthly_goals')),
  enabled boolean not null default false,
  remind_time time not null default '20:00',
  day_of_week int not null default 0 check (day_of_week between 0 and 6),
  day_of_month int not null default 1 check (day_of_month between 1 and 28),
  unique (user_id, kind)
);
