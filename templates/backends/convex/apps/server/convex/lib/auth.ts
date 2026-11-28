import type { QueryCtx } from "../_generated/server";

/**
 * The signed-in user's id, or an error when nobody is signed in. Every function that reads or
 * writes a user's data starts with this, and filters by the id it returns.
 */
export async function requireUserId(ctx: QueryCtx): Promise<string> {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) throw new Error("Sign in first.");
  return identity.subject;
}
