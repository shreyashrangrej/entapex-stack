import { AuthKitProvider } from "@workos-inc/authkit-nextjs/components";
import type { ReactNode } from "react";
import { SetupNotice } from "@/components/setup-notice";

/** WorkOS AuthKit for the whole app. Shows setup steps until WORKOS_CLIENT_ID is set. */
export function AuthProvider({ children }: { children: ReactNode }) {
  if (!process.env.WORKOS_CLIENT_ID) {
    return (
      <SetupNotice
        service="WorkOS"
        variables={["WORKOS_CLIENT_ID"]}
        help="Copy it from the WorkOS dashboard → API keys, and add http://localhost:3000/callback under Redirects."
      />
    );
  }
  return <AuthKitProvider>{children}</AuthKitProvider>;
}
