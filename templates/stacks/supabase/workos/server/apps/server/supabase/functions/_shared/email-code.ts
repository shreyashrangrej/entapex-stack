// Email sign-in codes with WorkOS Magic Auth, for the phone app. They need WORKOS_API_KEY, which
// can't ship inside an app, so the app asks this edge function. (The web app does the same in its own
// server actions.) WorkOS emails the code; while developing it's also printed in the edge function logs.

const API = "https://api.workos.com/user_management";

export const SETUP =
  "Email sign-in isn't set up yet. Add WORKOS_API_KEY to apps/server/.env (WorkOS dashboard → API keys), then restart pnpm dev (supabase stop, then supabase start).";

export interface WorkosKeys {
  apiKey?: string;
  clientId?: string;
  developing: boolean;
}

/** Asks WorkOS to email a code. Returns an error message, or null. */
export async function sendCode(keys: WorkosKeys, email: string): Promise<string | null> {
  if (!keys.apiKey) return SETUP;
  const res = await fetch(`${API}/magic_auth`, {
    method: "POST",
    headers: { Authorization: `Bearer ${keys.apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });
  const data = (await res.json().catch(() => ({}))) as { code?: string };
  if (!res.ok) return problem(res.status, data, "send");
  if (keys.developing && data.code) printCode(email, data.code);
  return null;
}

/** Checks a code. Returns WorkOS's tokens for the app to keep, or an error message. */
export async function verifyCode(
  keys: WorkosKeys,
  email: string,
  code: string,
): Promise<{ tokens: unknown } | { error: string }> {
  if (!keys.apiKey || !keys.clientId) return { error: SETUP };
  const res = await fetch(`${API}/authenticate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      grant_type: "urn:workos:oauth:grant-type:magic-auth:code",
      client_id: keys.clientId,
      client_secret: keys.apiKey,
      email,
      code,
    }),
  });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) return { error: problem(res.status, data, "verify") };
  return { tokens: data };
}

function problem(status: number, data: unknown, step: "send" | "verify"): string {
  const message = JSON.stringify(data);
  console.error(`WorkOS sign-in failed (${status}):`, message);
  if (status === 401)
    return "WorkOS rejected WORKOS_API_KEY. Check it in apps/server/.env (WorkOS dashboard → API keys).";
  if (/invalid.?client/i.test(message))
    return "WorkOS doesn't know WORKOS_CLIENT_ID. Check it in apps/server/.env (WorkOS dashboard → API keys).";
  if (/magic.?auth.*(disabled|not enabled)/i.test(message))
    return "Turn on Magic Auth in the WorkOS dashboard (Authentication → Magic Auth), then try again.";
  if (step === "verify") return "That code didn't work. Check it, or send a new one.";
  return "We couldn't send a code to that address. Check it and try again.";
}

function printCode(email: string, code: string) {
  console.log(
    [
      "",
      "┌─ Sign-in code ──────────────────────────────",
      `│ ${email}: ${code}`,
      "│ WorkOS also emails it to that address.",
      "└─────────────────────────────────────────────",
      "",
    ].join("\n"),
  );
}
