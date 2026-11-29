"use client";

import { ConvexAuthProvider } from "@convex-dev/auth/react";
import type { ReactNode } from "react";
import { SetupNotice } from "@/components/setup-notice";
import { convex, convexConfigured } from "@/lib/convex";

/** Convex with Convex Auth. The session is kept in the browser's local storage. */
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
  return <ConvexAuthProvider client={convex}>{children}</ConvexAuthProvider>;
}
