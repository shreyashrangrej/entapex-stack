"use client";

import { Account } from "@/components/account";
import { SignInScreen } from "@/components/sign-in-screen";
import { useSession } from "@/lib/session";

/** The whole app so far: sign in, then see your account. Build your product from here. */
export default function Home() {
  const { user, isPending, signOut } = useSession();

  if (isPending) {
    return (
      <main className="flex flex-1 items-center justify-center">
        <p className="text-sm text-muted-foreground" aria-live="polite">
          Loading…
        </p>
      </main>
    );
  }
  return user ? <Account user={user} onSignOut={signOut} /> : <SignInScreen />;
}
