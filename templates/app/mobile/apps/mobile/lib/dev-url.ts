import Constants from "expo-constants";

/**
 * Points a local development URL at the computer running `pnpm dev`.
 * On a phone, the Android emulator or the iOS simulator, "localhost" is the device itself, so a URL like
 * http://localhost:4000 is rewritten to the address that serves the JavaScript bundle.
 * Other URLs (a hosted server) are returned unchanged.
 */
export function devUrl(url: string): string {
  const host = Constants.expoConfig?.hostUri?.split(":")[0];
  if (!host) return url;
  return url.replace(/\/\/(localhost|127\.0\.0\.1)(?=[:/]|$)/, `//${host}`);
}
