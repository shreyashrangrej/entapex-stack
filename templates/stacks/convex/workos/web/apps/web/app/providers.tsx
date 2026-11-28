"use client";

import { ConvexProviderWithAuth } from "convex/react";
import type { ReactNode } from "react";
import { SetupNotice } from "@/components/setup-notice";
import { convex, convexConfigured } from "@/lib/convex";
import { useConvexWorkosAuth } from "@/lib/convex-auth";

/** Convex, signed in with the WorkOS access token. */
export function Providers({ children }: { children: ReactNode }) {
  if (!convexConfigured) {
    return (
      <SetupNotice
        service="Convex"
        variables={["NEXT_PUBLIC_CONVEX_URL"]}
        help="`pnpm dev` runs a local Convex deployment at http://127.0.0.1:3210."
      />
    );
  }
  return (
    <ConvexProviderWithAuth client={convex} useAuth={useConvexWorkosAuth}>
      {children}
    </ConvexProviderWithAuth>
  );
}
