/**
 * Headers that prove who is calling the API. Better Auth keeps the session in a cookie on this
 * site, and /api is forwarded to the server, so the browser sends it on its own.
 */
export function useAuthHeaders() {
  return async (): Promise<Record<string, string>> => ({});
}
