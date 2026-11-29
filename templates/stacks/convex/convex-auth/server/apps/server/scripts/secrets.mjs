import { generateKeyPairSync } from "node:crypto";

// Convex Auth signs its tokens with JWT_PRIVATE_KEY, and Convex checks them against JWKS.
// Both are made together, once, the first time `pnpm dev` runs.
let pair;
const keys = () => {
  pair ??= generateKeyPairSync("rsa", { modulusLength: 2048 });
  return pair;
};

/** Secrets `pnpm dev` creates in the Convex deployment when they are missing. */
export const secrets = {
  JWT_PRIVATE_KEY: () =>
    keys()
      .privateKey.export({ type: "pkcs8", format: "pem" })
      .toString()
      .trimEnd()
      .replace(/\n/g, " "),
  JWKS: () =>
    JSON.stringify({ keys: [{ use: "sig", ...keys().publicKey.export({ format: "jwk" }) }] }),
};
