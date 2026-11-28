---
name: flaky
description: Confirm whether a failing test is flaky (fails sometimes on the same code), find the cause or quarantine it with an issue so CI stays useful. Use with /entapex-test:flaky <test name or file>.
argument-hint: <test name or file>
---

# Flaky tests

1. **Confirm it:** run only that test 10 times on unchanged code
   (`pnpm --filter <package> exec vitest run <file> -t "<name>" --repeat=10`, or
   `pnpm --filter ./apps/web exec playwright test <file> --repeat-each=10`). Always failing means
   it's a real failure: fix the code instead.
2. **Look for the usual causes:** shared data between tests, timing (fixed sleeps, missing
   `await`), dates and time zones, test order, network calls. Fix it if you can, and run it 10 times
   again to prove it.
3. **Otherwise quarantine it:** mark it skipped with a reason and a link
   (`it.skip` / `test.fixme`, with a `// Flaky: #<issue>` comment), and open an issue:
   `gh issue create --title "Flaky test: <name>" --label flaky --body "<file, how often it fails, the error, what you tried>"`.
4. Report what you found and what you did.

Never quarantine a test that guards security or user data without telling the user.
