import { useAccessToken } from "./session";

/** Headers that prove who is calling the API: the auth provider's token, checked by the server. */
export function useAuthHeaders() {
  const getToken = useAccessToken();
  return async (): Promise<Record<string, string>> => {
    const token = await getToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
  };
}
