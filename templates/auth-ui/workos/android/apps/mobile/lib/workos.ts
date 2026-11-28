import * as AuthSession from "expo-auth-session";
import * as SecureStore from "expo-secure-store";
import * as WebBrowser from "expo-web-browser";

// WorkOS AuthKit for a phone app: sign-in opens WorkOS's hosted page in the browser
// (OAuth with PKCE, no secret in the app). The refresh token is kept in secure storage and
// short-lived access tokens are fetched with it when needed.

WebBrowser.maybeCompleteAuthSession();

export const clientId = process.env.EXPO_PUBLIC_WORKOS_CLIENT_ID ?? "";
const API = "https://api.workos.com/user_management";
const STORE_KEY = "workos-session";

export interface WorkosUser {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
}

interface Stored {
  refreshToken: string;
  user: WorkosUser;
}

interface TokenResponse {
  user: { id: string; email: string; first_name: string | null; last_name: string | null };
  access_token: string;
  refresh_token: string;
}

/** undefined until loaded from secure storage, then the session or null. */
let session: Stored | null | undefined;
let access: { token: string; expiresAt: number } | null = null;
const listeners = new Set<() => void>();

function set(next: Stored | null) {
  session = next;
  for (const listener of listeners) listener();
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const current = () => session;

export async function load() {
  if (session !== undefined) return;
  const saved = await SecureStore.getItemAsync(STORE_KEY);
  set(saved ? (JSON.parse(saved) as Stored) : null);
}

async function authenticate(body: Record<string, string>) {
  const res = await fetch(`${API}/authenticate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ client_id: clientId, ...body }),
  });
  if (!res.ok) throw new Error(`WorkOS sign-in failed (${res.status}): ${await res.text()}`);
  const data = (await res.json()) as TokenResponse;
  const stored: Stored = {
    refreshToken: data.refresh_token,
    user: {
      id: data.user.id,
      email: data.user.email,
      firstName: data.user.first_name,
      lastName: data.user.last_name,
    },
  };
  await SecureStore.setItemAsync(STORE_KEY, JSON.stringify(stored));
  access = { token: data.access_token, expiresAt: expiry(data.access_token) };
  set(stored);
}

/** When a JWT expires, in milliseconds. */
function expiry(token: string): number {
  const part = token.split(".")[1] ?? "";
  const json = atob(
    part
      .replace(/-/g, "+")
      .replace(/_/g, "/")
      .padEnd(Math.ceil(part.length / 4) * 4, "="),
  );
  return (JSON.parse(json) as { exp: number }).exp * 1000;
}

/** Opens WorkOS's hosted page. Resolves to true once signed in. */
export async function signInWithBrowser(mode: "sign-in" | "sign-up"): Promise<boolean> {
  // Add this redirect URI in the WorkOS dashboard (Redirects). In Expo Go it starts with exp://.
  const redirectUri = AuthSession.makeRedirectUri({ path: "callback" });
  const request = new AuthSession.AuthRequest({
    clientId,
    redirectUri,
    responseType: AuthSession.ResponseType.Code,
    usePKCE: true,
    scopes: [],
    extraParams: { provider: "authkit", ...(mode === "sign-up" ? { screen_hint: "sign-up" } : {}) },
  });
  const result = await request.promptAsync({ authorizationEndpoint: `${API}/authorize` });
  if (result.type !== "success" || !result.params.code || !request.codeVerifier) return false;
  await authenticate({
    grant_type: "authorization_code",
    code: result.params.code,
    code_verifier: request.codeVerifier,
  });
  return true;
}

/** A valid access token for calling the backend, refreshed when it is about to expire. */
export async function getAccessToken(): Promise<string | null> {
  await load();
  if (!session) return null;
  if (access && access.expiresAt - 60_000 > Date.now()) return access.token;
  try {
    await authenticate({ grant_type: "refresh_token", refresh_token: session.refreshToken });
    return access?.token ?? null;
  } catch {
    await signOut();
    return null;
  }
}

export async function signOut() {
  access = null;
  await SecureStore.deleteItemAsync(STORE_KEY);
  set(null);
}
