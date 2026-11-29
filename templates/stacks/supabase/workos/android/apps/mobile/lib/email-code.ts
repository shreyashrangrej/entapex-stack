import { devUrl } from "./dev-url";
import type { TokenResponse } from "./workos";

const url = devUrl(process.env.EXPO_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321");
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

async function call(body: Record<string, string>) {
  try {
    const res = await fetch(`${url}/functions/v1/workos-code`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: key, Authorization: `Bearer ${key}` },
      body: JSON.stringify(body),
    });
    return (await res.json()) as { error?: string | null; tokens?: TokenResponse };
  } catch {
    return { error: "Couldn't reach Supabase. Is pnpm dev running?" };
  }
}

/** Email codes go through the workos-code edge function, which holds WORKOS_API_KEY. */
export function useEmailCode() {
  return {
    send: async (email: string) => (await call({ action: "send", email })).error ?? null,
    verify: async (
      email: string,
      code: string,
    ): Promise<{ tokens: TokenResponse } | { error: string }> => {
      const result = await call({ action: "verify", email, code });
      return result.tokens
        ? { tokens: result.tokens }
        : { error: result.error ?? "Something went wrong. Try again." };
    },
  };
}
