---
name: changelog
description: Write the changelog entry for everything merged since the last release, in plain words for the people who use the app. Use with /entapex-release:changelog, or as part of a release.
---

# Write the changelog

1. Find the last release: `git describe --tags --abbrev=0` (no tags: start from the first commit).
2. List what changed since then: `gh pr list --state merged --search "merged:>=<date of that tag>"`
   (or `git log <tag>..HEAD --oneline` without GitHub). Read the titles and descriptions.
3. Write a new section at the top of `CHANGELOG.md` (create it with a `# Changelog` heading):

   ```markdown
   ## <version> (<YYYY-MM-DD>)

   ### New
   - <What people can do now, one line each, linking the pull request: (#12)>

   ### Fixed
   - <What works now that didn't.>

   ### Changed
   - <Behaviour that's different. Say what people need to do, if anything.>
   ```

   Leave out empty groups and purely internal changes (refactors, tests, CI) unless they matter
   to users.
