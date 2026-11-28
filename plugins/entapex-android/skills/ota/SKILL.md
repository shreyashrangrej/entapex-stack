---

name: ota
description: Ship a JavaScript-only fix to installed Android apps without a store release, with EAS Update. Use with /entapex-android:ota [channel] when a change touches no native code.
argument-hint: "[channel]"
disable-model-invocation: true
---

# Over-the-air update

Only for changes to JavaScript and assets. Anything that adds a native module or changes
`app.json` plugins, permissions or the Expo SDK needs a new build instead.

1. Set up once in `apps/mobile`: `pnpm dlx eas-cli@latest update:configure`, then make a new build
   so installed apps know where to look for updates.
2. `pnpm check` must pass.
3. Publish (the channel is "$ARGUMENTS", or `production` when that is empty): `pnpm dlx eas-cli@latest update --channel <channel> --message "<what changed>"`.
4. Report the update group and how to roll back:
   `pnpm dlx eas-cli@latest update:republish --group <previous group id>`.
