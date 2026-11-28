---

name: spec
description: Turn an idea or a GitHub issue into a feature spec with testable acceptance criteria, saved in docs/features/<slug>/spec.md. Use when someone asks for a new feature, or with /entapex:spec <idea or #issue>.
argument-hint: <idea, or #123 for a GitHub issue>
---

# Write a feature spec

The spec is the contract for the rest of the workflow: `plan` turns it into tasks, `build` does
them, `verify` checks every acceptance criterion. Keep it short and concrete.

## Steps

1. **Read the project first:** `AGENTS.md` (the map and rules) and `entapex.json` (platforms,
   backend, auth). The spec must fit what the project is: don't plan an Android screen for a
   web-only project.
2. **Get the request.** The argument is the idea: $ARGUMENTS. If it is a GitHub issue
   (`#123` or a URL), read it with `gh issue view <n> --comments`.
3. **Ask only what changes the build.** At most three questions, and only if the answer changes
   the data, the screens or the scope. For everything else, pick the simplest reasonable option
   and write it down under **Assumptions**. If you are running without a person to answer, don't
   ask: assume.
4. **Pick a slug:** lowercase words joined by dashes, like `shopping-list`.
5. **Write `docs/features/<slug>/spec.md`** with exactly these sections:

   ```markdown
   # <Feature name>

   <One paragraph: what it is and who it's for.>

   ## Stories
   - As a <user>, I can <do something> so that <why>.

   ## Acceptance criteria
   - [ ] AC1: <observable behaviour on a platform, testable by a person or a script>

   ## Data
   <Each table in generator syntax: `shopping-items: title:text,quantity:integer?,bought:boolean`.
   Say who owns each row (normally the signed-in user).>

   ## Screens
   - web `/shopping`: <what it shows, what you can do>
   - Android `shopping`: <same>

   ## API
   <Operations beyond list/create/update/remove, if any.>

   ## Out of scope
   - <Things someone might expect that this does not do.>

   ## Assumptions
   - <Decisions you made without asking.>
   ```

6. **Check the criteria.** Each one names a platform or the API, describes something you can see
   or call, and includes the privacy case where data is per user ("another user doesn't see it").
7. **Reply** with the slug, the criteria and the assumptions, and the next step:
   `/entapex:plan <slug>`.

## Rules

- No code in this step. The only file you write is the spec.
- Use the generator's field types (text, integer, boolean, timestamp) so `plan` can map data
  straight to `pnpm gen`.
