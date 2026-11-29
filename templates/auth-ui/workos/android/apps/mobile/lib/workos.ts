import * as AuthSession from "expo-auth-session";
import * as SecureStore from "expo-secure-store";
import * as WebBrowser from "expo-web-browser";

// WorkOS for a phone app. Google opens in the browser (OAuth with PKCE, no secret in the app);
// email codes go through the backend, which holds WORKOS_API_KEY (lib/email-code.ts). The
// refresh token is kept in secure storage and short-lived access tokens are fetched with it.

WebBrowser.maybeCompleteAuthSession();

export const clientId = process.env.EXPO_PUBLIC_WORKOS_CLIENT_ID ?? "";
const API = "https://api.workos.com/user_management";
const STORE_KEY = "workos-session";

export interface WorkosUser {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  profilePictureUrl: string | null;
}

interface Stored {
  refreshToken: string;
  user: WorkosUser;
}

/** What WorkOS's authenticate endpoint returns, also passed through by the backend. */
export interface TokenResponse {
  user: {
    id: string;
    email: string;
    first_name: string | null;
    last_name: string | null;
    profile_picture_url?: string | null;
  };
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
  await save((await res.json()) as TokenResponse);
}

/** Keeps a new sign-in: the user and refresh token in secure storage, the access token in memory. */
export async function save(data: TokenResponse) {
  const stored: Stored = {
    refreshToken: data.refresh_token,
    user: {
      id: data.user.id,
      email: data.user.email,
      firstName: data.user.first_name,
      lastName: data.user.last_name,
      profilePictureUrl: data.user.profile_picture_url ?? null,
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

/**
 * Google sign-in in the browser. Resolves to true once signed in, false if it was cancelled.
 * Add the redirect URI in the WorkOS dashboard (Redirects); in Expo Go it starts with exp://.
 */
export async function signInWithGoogle(): Promise<boolean> {
  const redirectUri = AuthSession.makeRedirectUri({ path: "callback" });
  const request = new AuthSession.AuthRequest({
    clientId,
    redirectUri,
    responseType: AuthSession.ResponseType.Code,
    usePKCE: true,
    scopes: [],
    extraParams: { provider: "GoogleOAuth" },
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
