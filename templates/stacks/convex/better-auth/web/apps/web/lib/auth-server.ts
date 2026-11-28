import { convexBetterAuthNextJs } from "@convex-dev/better-auth/nextjs";

/** Forwards Better Auth requests from this site to the Convex deployment. */
export const { handler } = convexBetterAuthNextJs({
  convexUrl: process.env.NEXT_PUBLIC_CONVEX_URL ?? "",
  convexSiteUrl: process.env.NEXT_PUBLIC_CONVEX_SITE_URL ?? "",
});
