import type { AuthConfig } from "convex/server";

// Convex trusts tokens from your Clerk app. Turn on the Convex integration in the Clerk
// dashboard and put its Frontend API URL in apps/server/.env as CLERK_JWT_ISSUER_DOMAIN;
// `pnpm dev` copies it into Convex.
const domain = process.env.CLERK_JWT_ISSUER_DOMAIN;

export default {
  providers: domain ? [{ domain, applicationID: "convex" }] : [],
} satisfies AuthConfig;
