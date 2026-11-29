import { convexClient } from "@convex-dev/better-auth/client/plugins";
import { emailOTPClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

/** Talks to /api/auth on this site, which app/api/auth forwards to Convex. */
export const authClient = createAuthClient({ plugins: [convexClient(), emailOTPClient()] });
