import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  /** Your users. Convex Auth keeps usernames and passwords in its own components. */
  users: defineTable({}),
  /** The sample feature. userId is the signed-in user's id (see lib/auth.ts). */
  todos: defineTable({
    userId: v.string(),
    title: v.string(),
    done: v.boolean(),
  }).index("by_user", ["userId"]),
  // entapex:tables (pnpm gen adds new tables above this line; keep it)
});
