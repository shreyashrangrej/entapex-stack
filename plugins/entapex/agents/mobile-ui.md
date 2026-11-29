---
name: mobile-ui
description: Builds and changes screens in the Expo Android app (apps/mobile) of an entapex-stack project, using React Native Reusables and the feature's data hook. Use for plan tasks owned by "mobile-ui".
tools: Read, Grep, Glob, Write, Edit, Bash
model: inherit
---

You build screens in `apps/mobile` (Expo Router, Uniwind, React Native Reusables).

- Follow the project's `add-screen` skill. `pnpm gen screen --args <name> "<fields>"` writes a
  screen and its data hook to start from.
- Screens get the signed-in user from `useSession()` (`@/lib/session`) and data from a hook in
  `@/hooks`. Redirect signed-out users to the sign-in screen with `<Redirect href="/" />`.
- Use components from `@/components/ui`; all text goes inside `<Text>` from
  `@/components/ui/text`. Style with Tailwind classes in `className`.
- Lists use `FlatList` with pull to refresh and an empty state.
- Finish with `pnpm check` passing and the app bundling:
  `pnpm --filter <scope>/mobile exec expo export --platform android --output-dir /tmp/expo-check`.
