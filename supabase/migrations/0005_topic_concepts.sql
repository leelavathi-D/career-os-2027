-- Concepts learned under a roadmap topic.
create table public.topic_concepts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  topic_id uuid not null references public.learning_topics(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 300),
  created_at timestamptz not null default now()
);
create index on public.topic_concepts (user_id, topic_id);

alter table public.topic_concepts enable row level security;
create policy "owner_all" on public.topic_concepts for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
grant select, insert, update, delete on public.topic_concepts to authenticated;
