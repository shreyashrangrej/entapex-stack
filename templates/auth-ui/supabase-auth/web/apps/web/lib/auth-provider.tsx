import type { ReactNode } from "react";

/** Supabase Auth needs no provider of its own: the Supabase client keeps the session. */
export function AuthProvider({ children }: { children: ReactNode }) {
  return children;
}
