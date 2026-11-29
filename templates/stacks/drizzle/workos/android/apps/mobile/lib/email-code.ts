import { apiUrl } from "./api-url";
import type { TokenResponse } from "./workos";

const UNREACHABLE = "Couldn't reach the server. Is pnpm dev running?";
const NOT_SET_UP =
  "Email sign-in isn't set up yet. Add WORKOS_CLIENT_ID and WORKOS_API_KEY to apps/server/.env, then restart pnpm dev.";

async function post(path: string, body: Record<string, string>) {
  try {
    const res = await fetch(`${apiUrl()}/api/auth/${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (res.status === 404) return { error: NOT_SET_UP };
    return (await res.json()) as { error?: string | null; tokens?: TokenResponse };
  } catch {
    return { error: UNREACHABLE };
  }
}

/** Email codes go through the API server, which holds WORKOS_API_KEY (packages/auth). */
export function useEmailCode() {
  return {
    send: async (email: string) => (await post("email-code", { email })).error ?? null,
    verify: async (
      email: string,
      code: string,
    ): Promise<{ tokens: TokenResponse } | { error: string }> => {
      const result = await post("verify-code", { email, code });
      return result.tokens
        ? { tokens: result.tokens }
        : { error: result.error ?? "Something went wrong. Try again." };
    },
  };
}
