-- A guard for every table you add: row-level security must be on, or anyone with the public key
-- can read and change it. Run with `pnpm --filter <project>/server test:db` (needs the local
-- stack, which needs Docker). Add a test file per table for its own policies, like
-- `pnpm gen` writes.
begin;
create extension if not exists pgtap with schema extensions;
select plan(1);

select is(
  (select array_agg(tablename::text order by tablename) from pg_tables
    where schemaname = 'public' and not rowsecurity),
  null,
  'every table in public has row-level security turned on'
);

select * from finish();
rollback;
