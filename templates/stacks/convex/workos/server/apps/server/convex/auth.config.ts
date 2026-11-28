import type { AuthConfig } from "convex/server";

// Convex trusts WorkOS AuthKit access tokens. Put your client id in apps/server/.env as
// WORKOS_CLIENT_ID; `pnpm dev` copies it into Convex.
const clientId = process.env.WORKOS_CLIENT_ID;
const jwks = `https://api.workos.com/sso/jwks/${clientId}`;

export default {
  providers: clientId
    ? [
        {
          type: "customJwt",
          issuer: "https://api.workos.com/",
          algorithm: "RS256",
          jwks,
          applicationID: clientId,
        },
        {
          type: "customJwt",
          issuer: `https://api.workos.com/user_management/${clientId}`,
          algorithm: "RS256",
          jwks,
        },
      ]
    : [],
} satisfies AuthConfig;
