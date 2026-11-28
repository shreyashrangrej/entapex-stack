"use client";

import { useAuth } from "@clerk/nextjs";
import { ConvexProviderWithClerk } from "convex/react-clerk";
import type { ReactNode } from "react";
import { SetupNotice } from "@/components/setup-notice";
import { convex, convexConfigured } from "@/lib/convex";

/** Convex, signed in with the Clerk session. */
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
    <ConvexProviderWithClerk client={convex} useAuth={useAuth}>
      {children}
    </ConvexProviderWithClerk>
  );
}
