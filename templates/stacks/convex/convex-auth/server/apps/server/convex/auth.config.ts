import { convexAuthProvider } from "@convex-dev/auth/server";
import type { AuthConfig } from "convex/server";

// The deployment signs its own access tokens: no keys to set up.
export default {
  providers: [convexAuthProvider()],
} satisfies AuthConfig;
