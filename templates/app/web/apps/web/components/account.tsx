"use client";

import { CheckIcon, CopyIcon, KeyRoundIcon, LogOutIcon, MailIcon } from "lucide-react";
import { type ReactNode, useState } from "react";
import { OUTLINE } from "@/components/sign-in-form";
import { ThemeToggle } from "@/components/theme-toggle";
import { Tiles } from "@/components/tiles";
import { Button } from "@/components/ui/button";
import type { SessionUser } from "@/lib/session";
import { stack } from "@/lib/stack";
import { cn } from "@/lib/utils";

/** The signed-in screen: who you are, and a way out. Build your app from here. */
export function Account({
  user,
  onSignOut,
}: {
  user: SessionUser;
  onSignOut: () => Promise<void>;
}) {
  const [pending, setPending] = useState(false);
  const firstName = user.name?.split(/\s+/)[0];

  return (
    <div className="flex flex-1 flex-col">
      <header className="mx-auto flex w-full max-w-[1040px] flex-wrap items-center justify-between gap-4 px-4 py-5 sm:px-8">
        <span className="font-heading text-[21px] font-bold tracking-[-0.03em]">{stack.name}</span>
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <span className="flex h-11 items-center gap-2.5 rounded-full border bg-card py-0 pr-1.5 pl-1.5 text-sm sm:pr-4 font-medium shadow-xs">
            <Avatar user={user} className="size-8 text-xs" />
            <span className="hidden max-w-40 truncate sm:inline">{user.name ?? user.email}</span>
          </span>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[824px] flex-col gap-8 px-4 pt-10 pb-20 sm:px-8">
        <div className="flex flex-col items-start gap-3">
          <span className="inline-flex items-center gap-2 rounded-full bg-success-soft px-3 py-1.5 text-[13px] font-semibold text-success-foreground">
            <span className="size-1.75 rounded-full bg-success ring-3 ring-success/20" />
            Signed in
          </span>
          <h1 className="font-heading text-4xl leading-[1.1] font-semibold tracking-tight sm:text-[40px]">
            {firstName ? `Welcome back, ${firstName}` : "Welcome back"}
          </h1>
          <p className="text-muted-foreground">Here's the account you're signed in with.</p>
        </div>

        <section className="overflow-hidden rounded-[20px] border bg-card shadow-[0_1px_2px_rgb(11_11_16/4%),0_16px_40px_-16px_rgb(11_11_16/14%)]">
          <div className="relative h-30 overflow-hidden border-b border-panel-border bg-panel transition-colors duration-300">
            <Tiles
              tiles={BANNER}
              radius={10}
              hatchWidth={4}
              className="absolute top-3 right-4 grid-cols-[repeat(8,44px)] gap-2"
            />
          </div>
          <div className="relative -mt-12 flex flex-wrap items-end justify-between gap-5 px-7 pb-7">
            <div className="flex min-w-0 flex-col gap-4">
              <Avatar user={user} className="size-24 border-4 border-card text-[32px]" />
              <div className="flex min-w-0 flex-col gap-1">
                {user.name && (
                  <p className="truncate font-heading text-[26px] leading-tight font-semibold tracking-tight">
                    {user.name}
                  </p>
                )}
                {user.email && (
                  <p className="truncate text-[15px] text-muted-foreground">{user.email}</p>
                )}
              </div>
            </div>
            <Button
              variant="outline"
              className={`h-11 gap-2 px-4.5 shadow-xs ${OUTLINE}`}
              disabled={pending}
              onClick={async () => {
                setPending(true);
                await onSignOut();
                setPending(false);
              }}
            >
              <LogOutIcon />
              {pending ? "Signing out…" : "Sign out"}
            </Button>
          </div>
        </section>

        <section className="flex flex-col gap-3.5">
          <h2 className="font-semibold">Account details</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <Detail icon={<KeyRoundIcon />} label="User ID" action={<CopyButton text={user.id} />}>
              <span className="font-mono text-sm break-all">{user.id}</span>
            </Detail>
            {user.email && (
              <Detail icon={<MailIcon />} label="Email">
                <span className="break-all">{user.email}</span>
              </Detail>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}

// 8 × 2 tiles, read row by row.
// biome-ignore format: keep the grid shape
const BANNER = [
  "line", "line hatch", "soft", "line", "accent plus up", "line", "line bars", "ink",
  "soft plus", "line", "line tri", "ink down", "line", "soft", "line", "line hatch",
];

function Avatar({ user, className }: { user: SessionUser; className: string }) {
  // "Ada Lovelace" → AL; with no name, the email's first letter.
  const initials = user.name
    ? user.name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase())
        .join("")
    : (user.email?.[0]?.toUpperCase() ?? "");

  return user.image ? (
    // A remote avatar from the auth provider; next/image would need each host allowed.
    // biome-ignore lint/performance/noImgElement: see above
    <img src={user.image} alt="" className={cn("shrink-0 rounded-full object-cover", className)} />
  ) : (
    <span
      aria-hidden="true"
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-brand font-heading font-semibold text-brand-foreground",
        className,
      )}
    >
      {initials || "?"}
    </span>
  );
}

function Detail({
  icon,
  label,
  action,
  children,
}: {
  icon: ReactNode;
  label: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="relative flex flex-col gap-2 rounded-2xl border bg-card px-5 py-4.5 text-[15px] font-medium shadow-xs">
      <span className="flex items-center gap-2 text-[13px] text-muted-foreground [&_svg]:size-3.5">
        {icon}
        {label}
      </span>
      <div className="pr-10">{children}</div>
      {action && <div className="absolute top-2 right-2">{action}</div>}
    </div>
  );
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      variant="ghost"
      size="icon-lg"
      className="size-11 rounded-[10px] text-muted-foreground transition-colors duration-150 hover:bg-secondary hover:text-foreground dark:hover:bg-secondary"
      aria-label={copied ? "Copied" : "Copy user ID"}
      title={copied ? "Copied" : "Copy user ID"}
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 1600);
      }}
    >
      {copied ? <CheckIcon /> : <CopyIcon />}
    </Button>
  );
}
