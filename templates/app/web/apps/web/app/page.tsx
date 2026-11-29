"use client";

import { Account } from "@/components/account";
import { SignInForm } from "@/components/sign-in-form";
import { useSession } from "@/lib/session";
import { stack } from "@/lib/stack";

/** The whole app so far: sign in, then see your account. Build your product from here. */
export default function Home() {
  const { user, isPending, signOut } = useSession();

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-8 p-6">
      <h1 className="text-2xl font-semibold tracking-tight">{stack.name}</h1>
      {isPending ? (
        <p className="text-sm text-muted-foreground" aria-live="polite">
          Loading…
        </p>
      ) : user ? (
        <Account user={user} onSignOut={signOut} />
      ) : (
        <SignInForm />
      )}
    </main>
  );
}
