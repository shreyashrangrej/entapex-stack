import { authClient } from "./auth-client";

/** Headers that prove who is calling the API: the session cookie Better Auth keeps in secure storage. */
export function useAuthHeaders() {
  return async (): Promise<Record<string, string>> => {
    const cookie = await authClient.getCookie();
    return cookie ? { Cookie: cookie } : {};
  };
}
