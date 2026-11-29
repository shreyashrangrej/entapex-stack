// The phone app's email sign-in codes (WorkOS Magic Auth). WORKOS_API_KEY stays here, on the
// server (supabase/config.toml → [edge_runtime.secrets]).
//   POST { action: "send", email }          → { error: string | null }
//   POST { action: "verify", email, code }  → { tokens } or { error }
import { sendCode, verifyCode } from "../_shared/email-code.ts";

/** A secret, or undefined when it's empty or still the env(...) placeholder from config.toml. */
const secret = (name: string) => {
  const value = Deno.env.get(name);
  return value && !value.startsWith("env(") ? value : undefined;
};

const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
const keys = {
  apiKey: secret("WORKOS_API_KEY"),
  clientId: secret("WORKOS_CLIENT_ID"),
  // Hosted projects live on supabase.co; anything else is the local stack.
  developing: !supabaseUrl.includes(".supabase.co"),
};

Deno.serve(async (request) => {
  if (request.method !== "POST") return new Response("Not found", { status: 404 });
  const body = (await request.json().catch(() => ({}))) as {
    action?: string;
    email?: string;
    code?: string;
  };
  const email = String(body.email ?? "").trim();
  if (body.action === "send") {
    const error = await sendCode(keys, email);
    return Response.json({ error }, { status: error ? 400 : 200 });
  }
  if (body.action === "verify") {
    const result = await verifyCode(keys, email, String(body.code ?? ""));
    return Response.json(result, { status: "error" in result ? 400 : 200 });
  }
  return new Response("Not found", { status: 404 });
});
