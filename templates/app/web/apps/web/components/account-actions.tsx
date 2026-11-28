"use client";

import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { useSession } from "@/lib/session";

/** Sign-in buttons, or a link to the todos once signed in. */
export function AccountActions() {
  const { user, isPending } = useSession();

  if (isPending) return <div className="h-9" />;

  if (user) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/todos" className={buttonVariants()}>
          Open your todos
        </Link>
        <span className="text-sm text-muted-foreground">
          Signed in as {user.email || user.name}
        </span>
      </div>
    );
  }

  // Plain links: with hosted sign-in (Clerk, WorkOS) these routes redirect to another site.
  return (
    <div className="flex flex-wrap gap-3">
      <a href="/sign-up" className={buttonVariants()}>
        Create an account
      </a>
      <a href="/sign-in" className={buttonVariants({ variant: "outline" })}>
        Sign in
      </a>
    </div>
  );
}
