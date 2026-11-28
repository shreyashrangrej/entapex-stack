-- Row-level security for todos. Run with `pnpm --filter <project>/server test:db` (needs the
-- local stack, which needs Docker). Everything runs in a transaction that is rolled back.
begin;
create extension if not exists pgtap with schema extensions;
select plan(6);

-- Users live in the auth provider; a test user is just the "sub" in the token.
-- Alice adds a todo; user_id fills itself in from her token.
set local role authenticated;
set local request.jwt.claims to '{"sub":"user_alice","role":"authenticated"}';
insert into public.todos (title) values ('Buy milk');
select is((select count(*)::int from public.todos), 1, 'Alice sees her todo');
select is((select user_id from public.todos limit 1), 'user_alice', 'the todo belongs to Alice');
select throws_ok($$ insert into public.todos (title) values ('') $$, '23514', null, 'empty titles are refused');

-- Bob sees nothing and can't add a todo for Alice.
set local request.jwt.claims to '{"sub":"user_bob","role":"authenticated"}';
select is((select count(*)::int from public.todos), 0, 'Bob does not see Alice''s todo');
select throws_ok(
  $$ insert into public.todos (title, user_id) values ('Sneaky', 'user_alice') $$,
  '42501', null, 'Bob cannot add a todo for Alice'
);

-- Signed out sees nothing.
reset role;
set local role anon;
select is((select count(*)::int from public.todos), 0, 'signed-out visitors see nothing');

select * from finish();
rollback;
