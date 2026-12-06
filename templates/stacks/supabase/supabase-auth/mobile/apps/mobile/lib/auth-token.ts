/** Supabase Auth: the Supabase client manages the session itself, so there is no outside token. */
export function useAuthToken(): (() => Promise<string | null>) | undefined {
  return undefined;
}
