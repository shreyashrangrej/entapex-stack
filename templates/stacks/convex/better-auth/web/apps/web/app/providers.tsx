"use client";

import { ConvexBetterAuthProvider } from "@convex-dev/better-auth/react";
import type { ReactNode } from "react";
import { SetupNotice } from "@/components/setup-notice";
import { authClient } from "@/lib/auth-client";
import { convex, convexConfigured } from "@/lib/convex";

/** Convex, signed in with the Better Auth session. */
export function Providers({ children }: { children: ReactNode }) {
  if (!convexConfigured) {
    return (
      <SetupNotice
        service="Convex"
        variables={["NEXT_PUBLIC_CONVEX_URL", "NEXT_PUBLIC_CONVEX_SITE_URL"]}
        help="`pnpm dev` runs a local Convex deployment at http://127.0.0.1:3210."
      />
    );
  }
  return (
    <ConvexBetterAuthProvider client={convex} authClient={authClient}>
      {children}
    </ConvexBetterAuthProvider>
  );
}
