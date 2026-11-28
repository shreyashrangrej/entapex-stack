import { ClerkProvider } from "@clerk/nextjs";
import type { ReactNode } from "react";
import { SetupNotice } from "@/components/setup-notice";

/**
 * Clerk for the whole app. While developing, Clerk runs without keys ("keyless mode") and
 * offers to claim the app in its dashboard. Production builds need the keys.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  if (process.env.NODE_ENV === "production" && !process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
    return (
      <SetupNotice
        service="Clerk"
        variables={["NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY", "CLERK_SECRET_KEY"]}
        help="Copy both from the Clerk dashboard → Configure → API keys."
      />
    );
  }
  return <ClerkProvider>{children}</ClerkProvider>;
}
