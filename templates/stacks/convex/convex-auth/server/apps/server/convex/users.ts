import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { components } from "./_generated/api";
import { internalMutation, query } from "./_generated/server";

/** Called by Convex Auth when someone signs up. Add profile fields to the users table here. */
export const createUser = internalMutation({
  args: { method: v.object({ name: v.literal("usernamePassword"), profile: v.object({}) }) },
  returns: v.id("users"),
  handler: async (ctx) => ctx.db.insert("users", {}),
});

/** The signed-in user, for the apps' header. */
export const me = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;
    const username = await ctx.runQuery(components.authUsername.public.getUsername, { userId });
    return { id: userId, name: username ?? "" };
  },
});
