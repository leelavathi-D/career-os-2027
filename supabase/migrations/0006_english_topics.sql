-- English speaking skills topics, spread across the six months. Idempotent; safe to re-run.
create or replace function public.add_english_topics(uid uuid) returns void
language plpgsql security definer set search_path = public as $$
declare r record; mid uuid; n int;
begin
  for r in select * from (values
    (1,'Daily English speaking practice','Beginner',20,'High'),
    (1,'Pronunciation and clear speech','Beginner',6,'Medium'),
    (2,'Technical vocabulary and explaining concepts simply','Intermediate',8,'High'),
    (3,'Speaking in team meetings and stand-ups','Intermediate',6,'Medium'),
    (4,'Presenting and demoing your work','Intermediate',8,'High'),
    (5,'Explaining system design out loud','Advanced',8,'High'),
    (6,'Self-introduction and HR interview answers','Intermediate',8,'High'),
    (6,'Mock interview speaking practice','Advanced',10,'High'),
    (6,'Salary and offer negotiation conversations','Advanced',4,'Medium')
  ) as v(mn, name, diff, hrs, prio) loop
    select id into mid from learning_months where user_id = uid and year = 2027 and month_number = r.mn;
    continue when mid is null;
    continue when exists (select 1 from learning_topics where user_id = uid and name = r.name);
    select coalesce(max(sort_order), 0) + 1 into n from learning_topics where user_id = uid and month_id = mid;
    insert into learning_topics(user_id, month_id, name, description, category, difficulty, priority, estimated_hours, sort_order)
    values (uid, mid, r.name, 'Spoken-English practice. Record yourself, note mistakes and concepts as you go.', 'English', r.diff, r.prio, r.hrs, n);
  end loop;
end $$;
revoke all on function public.add_english_topics(uuid) from public, anon, authenticated;

-- Existing accounts.
do $$ declare u record; begin
  for u in select distinct user_id from public.learning_months loop perform public.add_english_topics(u.user_id); end loop;
end $$;

-- New accounts and re-seeds get them too.
create or replace function public.seed_my_data() returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  insert into profiles(id) values (auth.uid()) on conflict do nothing;
  perform seed_user_data(auth.uid());
  perform add_english_topics(auth.uid());
end $$;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles(id, display_name)
  values (new.id, coalesce(nullif(new.raw_user_meta_data->>'display_name',''), split_part(new.email,'@',1)))
  on conflict do nothing;
  perform public.seed_user_data(new.id);
  perform public.add_english_topics(new.id);
  return new;
end $$;
