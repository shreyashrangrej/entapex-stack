-- The sample feature: each signed-in user has their own todo list.
-- Users live in WorkOS, so user_id is the "sub" (user id) of their WorkOS token.
-- Row-level security makes Postgres itself refuse other users' rows, so the apps can query
-- the table directly.
create table public.todos (
  id uuid primary key default gen_random_uuid(),
  user_id text not null default (auth.jwt() ->> 'sub'),
  title text not null check (char_length(title) between 1 and 200),
  done boolean not null default false,
  created_at timestamptz not null default now()
);

create index todos_user_id_idx on public.todos (user_id);

alter table public.todos enable row level security;

create policy "Users read their own todos" on public.todos
  for select to authenticated using ((select auth.jwt() ->> 'sub') = user_id);
create policy "Users add their own todos" on public.todos
  for insert to authenticated with check ((select auth.jwt() ->> 'sub') = user_id);
create policy "Users change their own todos" on public.todos
  for update to authenticated using ((select auth.jwt() ->> 'sub') = user_id);
create policy "Users delete their own todos" on public.todos
  for delete to authenticated using ((select auth.jwt() ->> 'sub') = user_id);
