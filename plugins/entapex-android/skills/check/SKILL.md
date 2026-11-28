---

name: check
description: Check the Android app: bundle it, run it on an emulator or device, and drive it with Maestro flows (screenshots included). Use to verify Android screens after building them, or with /entapex-android:check [flow].
argument-hint: "[.maestro/flow.yaml]"
---

# Check the Android app

## 1. It bundles (always possible)

```bash
pnpm --filter <scope>/mobile exec expo export --platform android --output-dir /tmp/expo-check
```

This catches missing imports and modules that only fail on the phone. `<scope>` is the
project's package scope from the root `package.json` (`@my-app`).

## 2. It runs (needs an emulator or a phone)

- See what's connected: `adb devices`. No device? Start an emulator
  (`emulator -list-avds`, then `emulator -avd <name> &`), or say that this step needs a person
  with a phone and Expo Go.
- Start the app: `pnpm --filter <scope>/mobile android` (Expo starts Metro and opens the app).
- Watch Metro's output for red errors, and `adb logcat '*:E' | grep -i ReactNative` for crashes.

## 3. It works (Maestro flows)

Install once: `curl -fsSL "https://get.maestro.mobile.dev" | bash` (ask the user before
installing). Flows live in `apps/mobile/.maestro/`. A flow for a feature:

```yaml
appId: host.exp.exponent # Expo Go; a development build uses its own package name
---
- launchApp
- tapOn: "Sign in"
- tapOn: "Email"
- inputText: "test@example.com"
- tapOn: "Password"
- inputText: "test-password-1"
- tapOn: "Sign in"
- assertVisible: "Todos"
- takeScreenshot: .entapex/screenshots/android-todos
```

Run it: `maestro test apps/mobile/.maestro/<flow>.yaml` ($ARGUMENTS). Look at the screenshots.

## Rules

- Report what ran and what couldn't: a bundle check alone is ⚠️ for a "works on Android"
  criterion, not ✅.
