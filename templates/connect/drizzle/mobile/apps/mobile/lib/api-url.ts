import { devUrl } from "./dev-url";

/**
 * Where the API server is. Set EXPO_PUBLIC_API_URL in apps/mobile/.env for a hosted server.
 * In development the app uses the computer running `pnpm dev` (Expo Go and the emulator).
 */
export function apiUrl(): string {
  return devUrl(process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:4000").replace(/\/$/, "");
}
