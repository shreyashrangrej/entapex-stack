"use client";

import { CheckIcon } from "lucide-react";
import { Account } from "@/components/account";
import { SignInForm } from "@/components/sign-in-form";
import { ThemeToggle } from "@/components/theme-toggle";
import { Tiles } from "@/components/tiles";
import { useSession } from "@/lib/session";
import { stack } from "@/lib/stack";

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
  if (user) return <Account user={user} onSignOut={signOut} />;

  return (
    <div className="flex flex-1 gap-4 p-4">
      <section className="flex min-w-0 flex-[1_1_480px] flex-col px-2 py-2 sm:px-6">
        <header className="flex items-center justify-between gap-4">
          <span className="font-heading text-[21px] font-bold tracking-[-0.03em]">
            {stack.name}
          </span>
          <ThemeToggle />
        </header>
        <main className="flex flex-1 items-center justify-center py-10">
          <SignInForm />
        </main>
      </section>
      <Showcase />
    </div>
  );
}

/** The decorative panel beside the sign-in form on wide screens. Swap in your own pitch. */
function Showcase() {
  return (
    <aside className="relative hidden min-h-[560px] flex-[1_1_560px] flex-col justify-end overflow-hidden rounded-[24px] border border-panel-border bg-panel p-12 transition-colors duration-300 min-[1100px]:flex">
      <Tiles
        tiles={SHOWCASE}
        radius={14}
        hatchWidth={3}
        className="absolute top-12 left-1/2 -ml-70 w-140 grid-cols-6 gap-3"
      />
      <div
        aria-hidden="true"
        className="absolute top-37.5 left-1/2 ml-14 flex items-center gap-2.5 rounded-full border bg-card py-2 pr-2.5 pl-3.5 text-[13px] font-medium shadow-[0_1px_2px_rgb(11_11_16/5%),0_8px_20px_-10px_rgb(40_30_110/22%)] transition-colors duration-300 dark:border-[#2e2d38] dark:bg-[#1a1920] dark:shadow-[0_1px_2px_rgb(0_0_0/50%),0_10px_24px_-12px_rgb(0_0_0/70%)]"
      >
        Dark mode
        <span className="relative block h-4.5 w-8 rounded-full bg-art-line transition-colors duration-300 dark:bg-brand">
          <span className="absolute top-0.5 left-0.5 size-3.5 rounded-full bg-white shadow-[0_1px_2px_rgb(0_0_0/25%)] transition-[left] duration-280 ease-[cubic-bezier(.2,.8,.2,1)] dark:left-4" />
        </span>
      </div>
      <div
        aria-hidden="true"
        className="absolute top-59.5 left-1/2 -ml-37.5 flex w-75 flex-col gap-3.5 rounded-[18px] border bg-card p-4.5 shadow-[0_1px_2px_rgb(11_11_16/4%),0_20px_44px_-18px_rgb(40_30_110/28%)] transition-colors duration-300 dark:border-[#2e2d38] dark:bg-[#1a1920] dark:shadow-[0_1px_2px_rgb(0_0_0/50%),0_24px_48px_-16px_rgb(0_0_0/75%)]"
      >
        <div className="flex items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand font-heading text-[15px] font-semibold text-brand-foreground">
            JD
          </span>
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="text-[15px] font-semibold">Jane Doe</span>
            <span className="text-[13px] text-muted-foreground">jane@example.com</span>
          </span>
        </div>
        <div className="h-px bg-border dark:bg-[#2e2d38]" />
        <div className="flex items-center justify-between gap-2 text-[13px]">
          <span className="flex items-center gap-2">
            <CheckIcon className="size-[15px] text-brand" strokeWidth={2.4} />
            Signed in with Google
          </span>
          <span className="rounded-full bg-[#ece9fe] px-2.25 py-0.75 text-xs font-medium text-brand-soft-foreground dark:bg-[#24204a]">
            Active
          </span>
        </div>
      </div>
      <div className="relative flex max-w-[460px] flex-col gap-3.5">
        <h2 className="font-heading text-[34px] leading-[1.15] font-semibold tracking-[-0.03em] text-balance">
          A clean starting point for your next web app.
        </h2>
        <p className="text-base leading-relaxed text-pretty text-muted-foreground">
          Google and email sign-in, a profile page, and light and dark themes, ready to build on.
        </p>
      </div>
    </aside>
  );
}

// 6 × 5 tiles, read row by row.
// biome-ignore format: keep the grid shape
const SHOWCASE = [
  "line hatch", "line", "accent star up", "line", "line bars", "soft",
  "line", "soft plus", "line", "line", "line", "line tri",
  "ink up", "line", "line", "line", "line", "line hatch",
  "line bars", "line", "line", "line", "soft", "line",
  "soft", "line tri", "line hatch", "accent down", "line", "ink plus",
];
