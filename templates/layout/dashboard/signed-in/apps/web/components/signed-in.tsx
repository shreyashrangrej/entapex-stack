"use client";

import type { ReactNode } from "react";
import { SignInScreen } from "@/components/sign-in-screen";
import { useSession } from "@/lib/session";

/**
 * Shows its children to signed-in users, and the sign-in form to everyone else, at any address.
 * This only decides what is on screen: the backend still checks the user on every call.
 */
export function SignedIn({ children }: { children: ReactNode }) {
  const { user, isPending } = useSession();

  if (!isPending && !user) return <SignInScreen />;
  return (
    <>
      {isPending && (
        <main className="flex flex-1 items-center justify-center">
          <p className="text-sm text-muted-foreground" aria-live="polite">
            Loading…
          </p>
        </main>
      )}
      {/* Rendered but hidden while the session loads: Next.js warns about pages left out. */}
      <div className={isPending ? "hidden" : "contents"}>{children}</div>
    </>
  );
}
