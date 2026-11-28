---

name: build
description: Build the Android app with EAS (Expo Application Services): a preview APK to install on phones, or a production App Bundle for Google Play. Use with /entapex-android:build [preview|production].
argument-hint: "[preview|production]"
disable-model-invocation: true
---

# Build the Android app with EAS

1. `pnpm check` must pass.
2. Log in (the user does this once): `pnpm dlx eas-cli@latest login`.
3. Set up the project once, inside `apps/mobile`: `pnpm dlx eas-cli@latest build:configure --platform android`.
   It adds `eas.json` and an Android package name to `app.json` (`com.<company>.<app>`; ask the
   user which one; it can't change after the first Play Store release). Make sure `eas.json` has:

   ```json
   {
     "build": {
       "preview": { "distribution": "internal", "android": { "buildType": "apk" } },
       "production": { "autoIncrement": true }
     }
   }
   ```

4. Put the production settings from `apps/mobile/.env.example` into EAS
   (`pnpm dlx eas-cli@latest env:create`), with hosted URLs, never localhost.
5. Build (the profile is "$ARGUMENTS", or `preview` when that is empty): `pnpm dlx eas-cli@latest build --platform android --profile <profile>` in
   `apps/mobile`. Report the build page URL; preview builds give an APK link to install.
