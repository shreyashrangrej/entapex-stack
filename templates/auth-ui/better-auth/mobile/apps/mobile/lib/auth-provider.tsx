import type { ReactNode } from "react";

/** Better Auth needs no provider: lib/auth-client.ts talks to the server directly. */
export function AuthProvider({ children }: { children: ReactNode }) {
  return children;
}
