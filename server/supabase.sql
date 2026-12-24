-- HSK Snow accounts. In Supabase: SQL Editor, New query, paste all of this, Run. Safe to run again.
create table if not exists public.progress (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb check (octet_length(data::text) < 1000000),
  news boolean not null default false,      -- asked for email updates
  news_at timestamptz,                      -- when they last changed that choice
  updated_at timestamptz not null default now()
);
alter table public.progress enable row level security;

-- Each person can reach only their own row. Visitors who are not signed in can reach nothing.
drop policy if exists "read own" on public.progress;
drop policy if exists "add own" on public.progress;
drop policy if exists "change own" on public.progress;
create policy "read own" on public.progress for select to authenticated using ((select auth.uid()) = user_id);
create policy "add own" on public.progress for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "change own" on public.progress for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on public.progress from anon, authenticated;
grant select on public.progress to authenticated;
grant insert (user_id, data, news), update (user_id, data, news) on public.progress to authenticated;

create or replace function public.progress_stamp() returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  if tg_op = 'INSERT' then
    if new.news then new.news_at := now(); end if;
  elsif new.news is distinct from old.news then new.news_at := now();
  end if;
  return new;
end $$;
drop trigger if exists progress_stamp on public.progress;
create trigger progress_stamp before insert or update on public.progress for each row execute function public.progress_stamp();

-- "Delete account" removes the sign-in and, through the cascade above, the progress row.
create or replace function public.delete_my_account() returns void language sql security definer set search_path = '' as $$
  delete from auth.users where id = (select auth.uid());
$$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
