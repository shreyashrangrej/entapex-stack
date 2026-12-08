"use client";

import { CheckIcon } from "lucide-react";
import { Account } from "@/components/account";
import { SignInForm } from "@/components/sign-in-form";
import { ThemeToggle } from "@/components/theme-toggle";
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
      <section className="flex min-w-0 flex-1 flex-col px-2 py-2 sm:px-6">
        <header className="flex items-center justify-between gap-4">
          <span className="font-heading text-xl font-bold tracking-tight">{stack.name}</span>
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
    <aside className="relative hidden min-h-[560px] flex-1 flex-col justify-end overflow-hidden rounded-3xl border border-panel bg-panel p-12 lg:flex dark:border-border">
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(560px_at_50%_300px,var(--glow),transparent_70%)]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-dots mask-[radial-gradient(ellipse_75%_60%_at_50%_38%,#000_25%,transparent_78%)]"
      />
      <div aria-hidden="true" className="absolute top-15 left-1/2 -ml-60 size-120">
        <div className="absolute inset-0 animate-[spin_120s_linear_infinite] rounded-full border border-white/8 motion-reduce:animate-none">
          <span className="absolute -top-1 left-1/2 -ml-1 size-2 rounded-full bg-[#8f85ff] shadow-[0_0_14px_3px_rgb(143_133_255/70%)]" />
        </div>
        <div className="absolute inset-17.5 animate-[spin_80s_linear_infinite_reverse] rounded-full border border-white/11 motion-reduce:animate-none">
          <span className="absolute top-1/2 -right-0.75 -mt-0.75 size-1.5 rounded-full bg-white shadow-[0_0_10px_2px_rgb(255_255_255/60%)]" />
        </div>
        <div className="absolute inset-35 rounded-full border border-white/14" />
      </div>
      <div
        aria-hidden="true"
        className="absolute top-62 left-1/2 -ml-37.5 flex w-75 flex-col gap-3.5 rounded-2xl border border-white/12 bg-white/6 p-4.5 text-[#f4f4f7] shadow-[0_24px_60px_-12px_rgb(0_0_0/60%)] backdrop-blur-md"
      >
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-full bg-[#8f85ff] font-heading text-[15px] font-semibold text-[#0a0a0d]">
            JD
          </span>
          <span className="flex flex-col gap-0.5">
            <span className="text-[15px] font-semibold">Jane Doe</span>
            <span className="text-[13px] text-white/65">jane@example.com</span>
          </span>
        </div>
        <div className="h-px bg-white/10" />
        <div className="flex items-center justify-between text-[13px] text-white/80">
          <span className="flex items-center gap-2">
            <CheckIcon className="size-4 text-[#a49cff]" />
            Signed in with Google
          </span>
          <span className="rounded-full bg-[#8f85ff]/18 px-2.5 py-0.5 text-xs font-medium text-[#cfcaff]">
            Active
          </span>
        </div>
      </div>
      <div className="relative flex max-w-[460px] flex-col gap-3.5">
        <h2 className="font-heading text-[34px] leading-[1.15] font-semibold tracking-tight text-balance text-[#f4f4f7]">
          A clean starting point for your next web app.
        </h2>
        <p className="text-base leading-relaxed text-pretty text-white/70">
          Google and email sign-in, an account page, and light and dark themes, ready to build on.
        </p>
      </div>
    </aside>
  );
}
