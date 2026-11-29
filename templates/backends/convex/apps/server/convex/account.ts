import { query } from "./_generated/server";
import { requireUserId } from "./lib/auth";

/** The signed-in user, as the backend sees them. A small example of a function that needs sign-in. */
export const me = query({
  args: {},
  handler: async (ctx) => {
    const id = await requireUserId(ctx);
    const identity = await ctx.auth.getUserIdentity();
    return { id, email: identity?.email ?? null, name: identity?.name ?? null };
  },
});
