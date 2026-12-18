-- Table privileges for the Supabase Data API roles.
-- Newer Supabase projects do not auto-grant access to tables created via SQL, which causes
-- "permission denied for table ..." even though RLS policies exist. RLS still limits rows to the owner.

grant usage on schema public to authenticated;

grant select, insert, update, delete on all tables in schema public to authenticated;
revoke insert, update, delete on public.achievements from authenticated;   -- shared reference data: read-only

-- Signed-out visitors get nothing.
revoke all on all tables in schema public from anon;

grant execute on function public.seed_my_data() to authenticated;

-- Tables created by later migrations get the same access automatically.
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
