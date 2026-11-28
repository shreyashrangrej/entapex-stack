import type { ReactNode } from "react";
import { SetupNotice } from "@/components/setup-notice";
import { clientId } from "./workos";

/** Shows setup steps until EXPO_PUBLIC_WORKOS_CLIENT_ID is set. */
export function AuthProvider({ children }: { children: ReactNode }) {
  if (!clientId) {
    return (
      <SetupNotice
        service="WorkOS"
        variables={["EXPO_PUBLIC_WORKOS_CLIENT_ID"]}
        help="Copy it from the WorkOS dashboard → API keys."
      />
    );
  }
  return children;
}
