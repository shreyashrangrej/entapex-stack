---

name: release
description: Send a production Android build to Google Play (internal, closed, open testing or production track) with EAS Submit. Use with /entapex-android:release [track].
argument-hint: "[internal|alpha|beta|production]"
disable-model-invocation: true
---

# Release to Google Play

The first upload of an app to Google Play must be done by hand in the Play Console; EAS can
upload every build after that. Always ask the user before submitting to the production track.

1. Build with the production profile (`/entapex-android:build production`).
2. The user creates a Google Play service account key once and adds it to EAS
   (`pnpm dlx eas-cli@latest credentials`). Never put the key file in the repository.
3. Submit, in `apps/mobile`:
   `pnpm dlx eas-cli@latest submit --platform android --latest --track <track>`, where the track is "$ARGUMENTS", or `internal` when that is empty.
4. Report the track and the version, and what testers need to do (join the testing track).
