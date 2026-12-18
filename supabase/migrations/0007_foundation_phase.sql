-- December 2026 Foundation Phase: technologies, trackable concepts and a daily log.
-- Kept in its own tables so it never affects the January–June roadmap percentages.

create table public.foundation_technologies (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 100),
  description text not null default '',
  roadmap_category text not null default '',          -- category used when a concept is carried into January
  is_custom boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  unique (user_id, name)
);

create table public.foundation_concepts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  technology_id uuid not null references public.foundation_technologies(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 200),
  description text not null default '',
  status text not null default 'Not Started' check (status in ('Not Started','Learning','Practiced','Completed','Needs Revision')),
  start_date date,
  completion_date date,
  study_hours numeric(6,1) not null default 0 check (study_hours between 0 and 1000),
  impl_notes text not null default '',
  resource_url text not null default '',
  confidence int check (confidence between 1 and 5),
  is_custom boolean not null default false,
  sort_order int not null default 0,
  carried_topic_id uuid references public.learning_topics(id) on delete set null,  -- January topic created by "carry over"
  carried_at timestamptz,
  created_at timestamptz not null default now(),
  check (completion_date is null or start_date is null or completion_date >= start_date)
);
create index on public.foundation_concepts (user_id, technology_id);
create index on public.foundation_concepts (user_id, status);

create table public.foundation_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  log_date date not null,
  technology_id uuid references public.foundation_technologies(id) on delete set null,
  concept_ids uuid[] not null default '{}',
  duration_minutes int not null default 0 check (duration_minutes between 0 and 1440),
  practical_work text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now()
);
create index on public.foundation_logs (user_id, log_date desc);

-- Row Level Security
do $$ declare t text; begin
  foreach t in array array['foundation_technologies','foundation_concepts','foundation_logs'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "owner_all" on public.%I for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;

-- Parent rows must belong to the same user (no cross-user references).
create or replace function public.assert_foundation_owner() returns trigger
language plpgsql as $$
declare parent_owner uuid;
begin
  if tg_table_name = 'foundation_concepts' then
    select user_id into parent_owner from public.foundation_technologies where id = new.technology_id;
    if parent_owner is distinct from new.user_id then raise exception 'technology belongs to a different user'; end if;
    if new.carried_topic_id is not null and not exists (select 1 from public.learning_topics where id = new.carried_topic_id and user_id = new.user_id) then
      raise exception 'topic belongs to a different user';
    end if;
  elsif tg_table_name = 'foundation_logs' and new.technology_id is not null then
    select user_id into parent_owner from public.foundation_technologies where id = new.technology_id;
    if parent_owner is distinct from new.user_id then raise exception 'technology belongs to a different user'; end if;
  end if;
  return new;
end $$;
create trigger own_fconcepts before insert or update on public.foundation_concepts for each row execute function public.assert_foundation_owner();
create trigger own_flogs before insert or update on public.foundation_logs for each row execute function public.assert_foundation_owner();

-- ───────────── default technologies and concepts ─────────────
-- 'concept|description|hours-estimate' per line; the estimate is only a hint in the description.
create or replace function public.seed_foundation(uid uuid) returns void
language plpgsql security definer set search_path = public as $$
declare t record; line text; parts text[]; tid uuid; n int; i int := 0;
begin
  if exists (select 1 from foundation_technologies where user_id = uid) then return; end if;
  for t in select * from (values
    ('Docker','Containers, images and local multi-service setups.','DevOps & Cloud', array[
      'Containers vs virtual machines|Why containers exist, namespaces and cgroups at a high level.',
      'Docker architecture|Docker client, daemon, registries and how they talk.',
      'Images and layers|How layers, caching and image tags work.',
      'Writing a Dockerfile|FROM, RUN, COPY, CMD vs ENTRYPOINT, EXPOSE and ENV.',
      'Building efficient images|Multi-stage builds, .dockerignore, small base images.',
      'Running and managing containers|run, exec, logs, stop, rm, restart policies, resource limits.',
      'Volumes and bind mounts|Persisting data outside the container lifecycle.',
      'Docker networking|Bridge, host, user-defined networks and port publishing.',
      'Environment variables and secrets|Passing configuration safely.',
      'Docker Compose|Defining and running multi-container apps with a compose file.',
      'Container registries|Tagging, pushing and pulling from Docker Hub / ECR.',
      'Dockerizing a Python API|Package a FastAPI app with Postgres using Compose.']),
    ('Apache Kafka','Event streaming: brokers, topics, producers and consumers.','Kafka', array[
      'Event streaming basics|Events, logs, pub/sub vs queues and why Kafka.',
      'Kafka architecture|Brokers, clusters, ZooKeeper/KRaft.',
      'Topics and partitions|How partitions give parallelism and ordering.',
      'Producers|Keys, partitioners, acks, retries and idempotence.',
      'Consumers and consumer groups|Rebalancing, parallel consumption.',
      'Offsets and commits|Auto vs manual commit, at-least-once vs exactly-once.',
      'Replication and fault tolerance|Leaders, followers, ISR, min.insync.replicas.',
      'Retention and log compaction|How long data is kept and compaction use cases.',
      'Kafka with Python|Produce and consume with confluent-kafka / kafka-python.',
      'Kafka Connect and schemas|Connectors, serialization, schema registry basics.',
      'Error handling and dead-letter topics|Retries, poison messages and idempotent consumers.',
      'Run Kafka locally with Docker|Compose setup and CLI tools.']),
    ('Kubernetes','Orchestrating containers: pods, services and deployments.','DevOps & Cloud', array[
      'Why Kubernetes|Problems orchestration solves and the control plane overview.',
      'Cluster architecture|API server, etcd, scheduler, kubelet, nodes.',
      'Pods|Smallest deployable unit, lifecycle and multi-container pods.',
      'Deployments and ReplicaSets|Rolling updates, rollbacks and scaling.',
      'Services|ClusterIP, NodePort, LoadBalancer and DNS discovery.',
      'ConfigMaps and Secrets|Externalising configuration.',
      'Volumes and persistent storage|PV, PVC and StorageClasses.',
      'Namespaces and labels|Organising and selecting resources.',
      'Ingress|Routing external HTTP traffic.',
      'Health probes and resources|Liveness, readiness, requests and limits.',
      'kubectl essentials|get, describe, logs, exec, apply, port-forward.',
      'Deploy an app on a local cluster|minikube or kind with a Deployment and Service.']),
    ('Linux','Command line, files, processes and networking for backend engineers.','DevOps & Cloud', array[
      'Filesystem hierarchy and navigation|Directory layout, paths, ls, cd, find.',
      'File operations and permissions|chmod, chown, umask and users/groups.',
      'Text processing|grep, sed, awk, cut, sort, uniq and pipes.',
      'Shell scripting basics|Variables, conditionals, loops and exit codes.',
      'Processes and signals|ps, top, kill, jobs, systemd basics.',
      'Package management|apt/yum, installing and updating software.',
      'Networking commands|curl, ping, ss, netstat, dig, ssh.',
      'Disk and memory usage|df, du, free, vmstat, lsof.',
      'Logs and troubleshooting|journalctl, tail -f, dmesg.',
      'Cron and scheduling|Scheduled jobs with cron and systemd timers.',
      'SSH and keys|Key-based login, config files and scp/rsync.']),
    ('Microservices','Designing, communicating and operating small services.','Distributed Systems', array[
      'Monolith vs microservices|Trade-offs, when to split and when not to.',
      'Service boundaries and domain-driven design|Bounded contexts and decomposition.',
      'Synchronous communication|REST and gRPC between services.',
      'Asynchronous messaging|Events, queues and eventual consistency.',
      'API gateway|Routing, auth, rate limiting at the edge.',
      'Service discovery and load balancing|How services find each other.',
      'Data management per service|Database-per-service and data duplication.',
      'Saga pattern and distributed transactions|Orchestration vs choreography.',
      'Resilience patterns|Timeouts, retries, circuit breakers, bulkheads.',
      'Observability|Centralised logs, metrics and distributed tracing.',
      'Configuration and secrets management|Twelve-factor config.',
      'Testing microservices|Contract tests and integration strategies.'])
  ) as v(name, descr, cat, concepts) loop
    i := i + 1;
    insert into foundation_technologies(user_id, name, description, roadmap_category, sort_order) values (uid, t.name, t.descr, t.cat, i) returning id into tid;
    n := 0;
    foreach line in array t.concepts loop
      n := n + 1;
      parts := string_to_array(line, '|');
      insert into foundation_concepts(user_id, technology_id, name, description, sort_order) values (uid, tid, parts[1], parts[2], n);
    end loop;
  end loop;
end $$;
revoke all on function public.seed_foundation(uuid) from public, anon, authenticated;

-- Existing accounts get the Foundation Phase now.
do $$ declare u record; begin
  for u in select distinct user_id from public.learning_months loop perform public.seed_foundation(u.user_id); end loop;
end $$;

-- ───────────── carry unfinished concepts into January 2027 ─────────────
-- One transaction: creates a January topic for each selected concept and links it back.
-- The December concept (status, hours, notes, dates) is left exactly as it was.
create or replace function public.carry_concepts_to_january(concept_ids uuid[]) returns int
language plpgsql security invoker set search_path = public as $$
declare jan uuid; c record; tid uuid; n int; moved int := 0;
begin
  select id into jan from learning_months where year = 2027 and month_number = 1 limit 1;
  if jan is null then raise exception 'January 2027 is not set up in your roadmap'; end if;
  select coalesce(max(sort_order), 0) into n from learning_topics where month_id = jan;
  for c in
    select fc.*, ft.name as tech_name, ft.roadmap_category
    from foundation_concepts fc join foundation_technologies ft on ft.id = fc.technology_id
    where fc.id = any(concept_ids) and fc.status <> 'Completed' and fc.carried_topic_id is null
    order by ft.sort_order, fc.sort_order
  loop
    n := n + 1;
    insert into learning_topics(user_id, month_id, name, description, category, difficulty, priority, estimated_hours, sort_order, notes)
    values (c.user_id, jan, c.tech_name || ': ' || c.name,
            coalesce(nullif(c.description, ''), 'Carried over from the December Foundation Phase.'),
            coalesce(nullif(c.roadmap_category, ''), c.tech_name), 'Intermediate', 'High', 4, n,
            'Carried over from December 2026 Foundation Phase. December status: ' || c.status ||
            '; study hours: ' || c.study_hours || coalesce('; confidence: ' || c.confidence || '/5', '') ||
            case when c.impl_notes <> '' then E'\nDecember notes: ' || c.impl_notes else '' end)
    returning id into tid;
    update foundation_concepts set carried_topic_id = tid, carried_at = now() where id = c.id;
    moved := moved + 1;
  end loop;
  return moved;
end $$;
grant execute on function public.carry_concepts_to_january(uuid[]) to authenticated;

-- ───────────── seed hooks (new accounts + "restore my data") ─────────────
create or replace function public.seed_my_data() returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  insert into profiles(id) values (auth.uid()) on conflict do nothing;
  perform seed_user_data(auth.uid());
  if to_regprocedure('public.add_english_topics(uuid)') is not null then perform public.add_english_topics(auth.uid()); end if;
  perform seed_foundation(auth.uid());
end $$;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles(id, display_name)
  values (new.id, coalesce(nullif(new.raw_user_meta_data->>'display_name',''), split_part(new.email,'@',1)))
  on conflict do nothing;
  perform public.seed_user_data(new.id);
  if to_regprocedure('public.add_english_topics(uuid)') is not null then perform public.add_english_topics(new.id); end if;
  perform public.seed_foundation(new.id);
  return new;
end $$;
