import { emailOTPClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

/** Talks to /api/auth on this site, which Next.js forwards to the API server. */
export const authClient = createAuthClient({ plugins: [emailOTPClient()] });
