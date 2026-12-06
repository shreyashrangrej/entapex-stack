import { useAccessToken } from "./session";

/** Hands WorkOS's token to Supabase, which checks it and applies row-level security. */
export function useAuthToken(): () => Promise<string | null> {
  return useAccessToken();
}
