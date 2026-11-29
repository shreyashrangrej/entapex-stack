import { authTables } from "@convex-dev/auth/server";
import { defineSchema } from "convex/server";

export default defineSchema({
  /** users, sessions and sign-in codes, managed by Convex Auth. Add profile fields to users there. */
  ...authTables,
  // entapex:tables (pnpm gen adds new tables above this line; keep it)
});
