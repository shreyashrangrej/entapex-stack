import { v } from "convex/values";
import { action } from "./_generated/server";
import { sendCode as send, verifyCode as verify } from "./lib/emailCode";

// The phone app's email sign-in codes (WorkOS Magic Auth). WORKOS_API_KEY stays in Convex.
// A local deployment (`pnpm dev`) counts as developing, so codes are printed in its logs too.

const keys = () => ({
  apiKey: process.env.WORKOS_API_KEY,
  clientId: process.env.WORKOS_CLIENT_ID,
  developing: (process.env.CONVEX_CLOUD_URL ?? "").startsWith("http://127.0.0.1"),
});

export const sendCode = action({
  args: { email: v.string() },
  handler: async (_ctx, { email }) => ({ error: await send(keys(), email.trim()) }),
});

export const verifyCode = action({
  args: { email: v.string(), code: v.string() },
  handler: async (_ctx, { email, code }) => verify(keys(), email.trim(), code),
});
