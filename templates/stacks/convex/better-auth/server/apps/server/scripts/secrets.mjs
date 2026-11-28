import { randomBytes } from "node:crypto";

/** Secrets `pnpm dev` creates in the Convex deployment when they are missing. */
export const secrets = {
  BETTER_AUTH_SECRET: () => randomBytes(32).toString("base64url"),
};
