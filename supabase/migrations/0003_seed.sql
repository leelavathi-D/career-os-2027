-- Achievement definitions + per-user seed (roadmap, projects, timetable, goals, reminders).

insert into public.achievements(key, title, description, icon, xp) values
 ('first_step','First Step','Complete your first learning topic','footprints',100),
 ('problem_solver','Problem Solver','Solve 25 DSA problems','puzzle',250),
 ('consistency_champion','Consistency Champion','Study 7 consecutive days','flame',200),
 ('backend_builder','Backend Builder','Complete the February backend roadmap','server',300),
 ('kafka_explorer','Kafka Explorer','Complete all Kafka fundamentals topics','radio',200),
 ('cloud_learner','Cloud Learner','Complete the AWS fundamentals topics','cloud',200),
 ('ai_engineer','AI Engineer','Complete the May AI engineering roadmap','brain',300),
 ('project_finisher','Project Finisher','Complete your first project','rocket',400),
 ('interview_ready','Interview Ready','Log 5 mock interviews and reach an average technical score of 7+','mic',400)
on conflict (key) do update set title = excluded.title, description = excluded.description, icon = excluded.icon, xp = excluded.xp;

create or replace function public.seed_user_data(uid uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  m record; line text; parts text[]; mid uuid; n int; pid uuid; k text; tt record;
begin
  if exists (select 1 from learning_months where user_id = uid) then return; end if;

  -- Roadmap: 'name|category|difficulty|hours|priority'
  for m in select * from (values
    (1,'Strong Foundations','Solid Python, DSA, SQL and Git fundamentals.', array[
      'Python fundamentals|Python|Beginner|10|High','Python data structures|Python|Beginner|8|High','Object-oriented programming|Python|Intermediate|8|High',
      'Exception handling|Python|Beginner|4|Medium','Python modules and packages|Python|Beginner|4|Medium','DSA fundamentals|DSA|Beginner|6|High',
      'Arrays|DSA|Beginner|8|High','Strings|DSA|Beginner|8|High','Hashing|DSA|Intermediate|8|High','Sorting|DSA|Intermediate|6|High','Binary search|DSA|Intermediate|6|High',
      'SQL fundamentals|Databases|Beginner|8|High','Joins|Databases|Intermediate|6|High','Subqueries|Databases|Intermediate|5|Medium','Indexes|Databases|Intermediate|5|Medium',
      'Git and GitHub|Tools|Beginner|4|Medium','REST API fundamentals|Backend|Beginner|6|High']),
    (2,'Backend Engineering','FastAPI, Node/Express, auth, PostgreSQL and testing.', array[
      'Advanced Python|Python|Advanced|10|High','FastAPI|Backend|Intermediate|12|High','Node.js fundamentals and revision|Backend|Intermediate|8|Medium','Express.js|Backend|Intermediate|8|Medium',
      'REST API architecture|Backend|Intermediate|6|High','Authentication|Backend|Intermediate|6|High','JWT|Backend|Intermediate|4|High','OAuth 2.0|Backend|Advanced|6|Medium',
      'PostgreSQL|Databases|Intermediate|10|High','Database relationships|Databases|Intermediate|5|High','Query optimization|Databases|Advanced|6|High','API security|Backend|Advanced|6|High',
      'Unit testing|Backend|Intermediate|5|Medium','Integration testing|Backend|Intermediate|5|Medium']),
    (3,'Distributed Systems','Microservices, Kafka, Docker, Redis and system design basics.', array[
      'Microservices architecture|Distributed Systems|Intermediate|8|High','Monolithic vs microservices|Distributed Systems|Intermediate|3|Medium','Apache Kafka architecture|Kafka|Intermediate|6|High',
      'Kafka producers|Kafka|Intermediate|4|High','Kafka consumers|Kafka|Intermediate|4|High','Consumer groups|Kafka|Intermediate|3|High','Partitions|Kafka|Intermediate|3|High',
      'Offsets|Kafka|Intermediate|3|High','Replication|Kafka|Advanced|4|Medium','Docker fundamentals|DevOps & Cloud|Beginner|5|High','Docker images|DevOps & Cloud|Intermediate|4|High',
      'Docker containers|DevOps & Cloud|Intermediate|4|High','Docker Compose|DevOps & Cloud|Intermediate|4|High','Redis|Distributed Systems|Intermediate|6|High','Caching|Distributed Systems|Intermediate|5|High',
      'System design fundamentals|System Design|Intermediate|8|High']),
    (4,'Cloud and System Design','AWS, CI/CD, Linux, networking and system design.', array[
      'AWS fundamentals|AWS|Beginner|6|High','EC2|AWS|Intermediate|5|High','S3|AWS|Beginner|4|High','IAM|AWS|Intermediate|5|High','RDS|AWS|Intermediate|4|Medium','Lambda|AWS|Intermediate|5|Medium',
      'Cloud deployment|DevOps & Cloud|Intermediate|6|High','CI/CD|DevOps & Cloud|Intermediate|6|High','Linux|DevOps & Cloud|Beginner|8|Medium','Computer networking|Fundamentals|Intermediate|8|Medium',
      'HTTP and HTTPS|Fundamentals|Beginner|4|High','Low-level design|System Design|Intermediate|8|High','Design patterns|System Design|Intermediate|8|High','High-level system design|System Design|Advanced|12|High',
      'Scalability and reliability|System Design|Advanced|6|High']),
    (5,'AI Engineering','ML fundamentals, LLMs, RAG, agents and AI-powered backends.', array[
      'Machine learning fundamentals|AI & LLMs|Beginner|8|Medium','Supervised and unsupervised learning|AI & LLMs|Intermediate|6|Medium','Model evaluation|AI & LLMs|Intermediate|4|Medium',
      'LLM fundamentals|AI & LLMs|Beginner|5|High','Prompt engineering|AI & LLMs|Beginner|4|High','Embeddings|AI & LLMs|Intermediate|4|High','Vector databases|AI & LLMs|Intermediate|5|High',
      'Retrieval-Augmented Generation|AI & LLMs|Intermediate|6|High','RAG architecture|AI & LLMs|Advanced|5|High','AI APIs|AI & LLMs|Intermediate|4|High','Function calling and tool use|AI & LLMs|Intermediate|5|High',
      'AI agents fundamentals|AI & LLMs|Advanced|6|High','AI application development|AI & LLMs|Advanced|10|High','Integrating AI into backend applications|AI & LLMs|Advanced|8|High']),
    (6,'Interview and Job Preparation','Revision, mock interviews, portfolio and applications.', array[
      'DSA revision|Interview Prep|Intermediate|12|High','Timed coding challenges|Interview Prep|Advanced|10|High','SQL interview questions|Interview Prep|Intermediate|5|High','Python interview questions|Interview Prep|Intermediate|5|High',
      'Backend interview questions|Interview Prep|Intermediate|6|High','JavaScript interview questions|Interview Prep|Intermediate|5|Medium','System design interviews|Interview Prep|Advanced|10|High',
      'Microservices interviews|Interview Prep|Advanced|4|Medium','Kafka interviews|Interview Prep|Advanced|4|Medium','Project explanations|Interview Prep|Intermediate|4|High','Resume improvement|Career|Beginner|3|High',
      'LinkedIn optimization|Career|Beginner|2|Medium','GitHub portfolio|Career|Beginner|4|High','Mock interviews|Interview Prep|Advanced|10|High','Company-specific interview preparation|Interview Prep|Advanced|8|High','Job applications|Career|Beginner|10|High'])
  ) as v(mn, title, goal, topics)
  loop
    insert into learning_months(user_id, year, month_number, title, goal) values (uid, 2027, m.mn, m.title, m.goal) returning id into mid;
    n := 0;
    foreach line in array m.topics loop
      n := n + 1;
      parts := string_to_array(line, '|');
      insert into learning_topics(user_id, month_id, name, description, category, difficulty, priority, estimated_hours, sort_order)
      values (uid, mid, parts[1], 'Part of "' || m.title || '". Add resources, a practical assignment and notes as you learn.', parts[2], parts[3], parts[5], parts[4]::numeric, n);
    end loop;
  end loop;

  -- Projects. Milestones are tasks with is_milestone = true.
  insert into projects(user_id, name, description, tech_stack, sort_order) values
    (uid, 'Scalable Analytics Platform', 'Event-driven analytics platform: ingest events through Kafka, process and store them in PostgreSQL, cache hot queries in Redis, expose a FastAPI backend and a React dashboard, containerised with Docker and deployed on AWS.', array['Python','FastAPI','PostgreSQL','Apache Kafka','Redis','Docker','AWS','React'], 1)
    returning id into pid;
  n := 0;
  foreach k in array array['Requirements and architecture','Database design','Backend development','API development','Kafka integration','Redis integration','Docker configuration','Testing','AWS deployment','Documentation'] loop
    n := n + 1; insert into project_tasks(user_id, project_id, title, is_milestone, sort_order) values (uid, pid, k, true, n);
  end loop;

  insert into projects(user_id, name, description, tech_stack, sort_order) values
    (uid, 'AI-Powered Knowledge Assistant', 'Retrieval-Augmented Generation assistant: ingest documents, generate embeddings, store them in a vector database, retrieve relevant context and answer questions through an LLM API, with a React front end and PostgreSQL for metadata.', array['Python','FastAPI','LLM API','RAG','Embeddings','Vector database','React','PostgreSQL'], 2)
    returning id into pid;
  n := 0;
  foreach k in array array['Problem definition','Architecture design','Document ingestion','Embedding generation','Vector database integration','Retrieval pipeline','LLM integration','Frontend development','Testing','Deployment'] loop
    n := n + 1; insert into project_tasks(user_id, project_id, title, is_milestone, sort_order) values (uid, pid, k, true, n);
  end loop;

  -- Timetable (editable)
  insert into timetable_slots(user_id, day_type, start_time, end_time, label, activity, sort_order) values
    (uid,'weekday','07:00','07:30','Morning DSA (30 min)','DSA',1),
    (uid,'weekday','19:30','20:15','Dinner and refresh','Break',2),
    (uid,'weekday','20:15','21:15','Main concept learning','Learning',3),
    (uid,'weekday','21:15','21:30','Break','Break',4),
    (uid,'weekday','21:30','22:15','Hands-on coding','Coding',5),
    (uid,'weekday','22:15','22:30','Revision','Revision',6),
    (uid,'weekend','09:00','10:00','DSA','DSA',1),
    (uid,'weekend','10:15','11:45','Technical learning','Learning',2),
    (uid,'weekend','16:00','17:00','Project development','Project',3),
    (uid,'weekend','17:00','17:30','Weekly revision','Revision',4);

  insert into study_goals(user_id, period, metric, target) values
    (uid,'daily','study_hours',2.5),(uid,'daily','dsa_solved',2),(uid,'daily','coding_tasks',1),(uid,'daily','revisions',1),
    (uid,'weekly','study_hours',18),(uid,'weekly','dsa_solved',10),(uid,'weekly','topics_completed',3),
    (uid,'monthly','topics_completed',15),(uid,'monthly','dsa_solved',40);

  insert into notification_preferences(user_id, kind, enabled, remind_time, day_of_week, day_of_month) values
    (uid,'daily_study',false,'20:00',0,1),(uid,'dsa_practice',false,'07:00',0,1),(uid,'revision',false,'22:15',0,1),
    (uid,'weekly_assessment',false,'18:00',0,1),(uid,'monthly_goals',false,'09:00',0,1);

  insert into company_preferences(user_id, company, preference, notes) values
    (uid,'Deloitte','Dream','Technology consulting – preferred company'),
    (uid,'Thoughtworks','Dream','Engineering-driven consultancy – preferred company');
end $$;
revoke all on function public.seed_user_data(uuid) from public, anon, authenticated;

-- Called by the app when a signed-in user has no roadmap yet (idempotent).
create or replace function public.seed_my_data() returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  insert into profiles(id) values (auth.uid()) on conflict do nothing;
  perform seed_user_data(auth.uid());
end $$;
revoke all on function public.seed_my_data() from public, anon;
grant execute on function public.seed_my_data() to authenticated;

-- New account => profile + full seed.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles(id, display_name)
  values (new.id, coalesce(nullif(new.raw_user_meta_data->>'display_name',''), split_part(new.email,'@',1)))
  on conflict do nothing;
  perform public.seed_user_data(new.id);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();
