"use client";

import { ArrowRightIcon, KeyRoundIcon, MailIcon } from "lucide-react";
import { type FormEvent, type ReactNode, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSignIn } from "@/lib/session";

/**
 * Sign in with Google, or with a one-time code sent to an email address. New emails get an
 * account on first sign-in, so there is no separate sign-up. The provider-specific part is in
 * lib/session.tsx.
 */
export function SignInForm() {
  const signIn = useSignIn();
  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function run(action: () => Promise<string | null>) {
    setPending(true);
    setError(null);
    const problem = await action();
    setPending(false);
    if (problem) setError(problem);
    return !problem;
  }

  async function sendCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = String(new FormData(event.currentTarget).get("email")).trim();
    if (await run(() => signIn.sendCode(value))) {
      setEmail(value);
      setNotice(null);
      setStep("code");
    }
  }

  async function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = String(new FormData(event.currentTarget).get("code")).replace(/\s/g, "");
    await run(() => signIn.verifyCode(email, code));
  }

  async function resend() {
    if (await run(() => signIn.sendCode(email))) setNotice("We sent a new code.");
  }

  if (step === "code") {
    return (
      <div className="flex w-full max-w-[380px] flex-col gap-7">
        <Heading title="Check your email">
          Enter the code we sent to <span className="font-medium text-foreground">{email}</span>.
        </Heading>
        <form onSubmit={verify} className="flex flex-col gap-4.5">
          <div className="flex flex-col gap-2">
            <Label htmlFor="code">Code</Label>
            <div className="relative">
              <KeyRoundIcon className={ICON} />
              <Input
                id="code"
                name="code"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9 ]*"
                maxLength={8}
                className={`${FIELD} font-mono tracking-[0.3em]`}
                autoFocus
                required
              />
            </div>
          </div>
          {signIn.codeHint && <p className="text-xs text-muted-foreground">{signIn.codeHint}</p>}
          {notice && <p className="text-sm text-muted-foreground">{notice}</p>}
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <Button type="submit" disabled={pending} className={PRIMARY}>
            {pending ? "Checking…" : "Continue"}
            <ArrowRightIcon />
          </Button>
        </form>
        <div className="flex justify-between text-sm">
          <button
            type="button"
            className="font-medium text-brand underline-offset-3 hover:underline"
            onClick={() => {
              setStep("email");
              setError(null);
            }}
          >
            Use another email
          </button>
          <button
            type="button"
            className="font-medium text-brand underline-offset-3 hover:underline"
            onClick={resend}
            disabled={pending}
          >
            Send a new code
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex w-full max-w-[380px] flex-col gap-7">
      <Heading title="Welcome back">Sign in to your account to continue.</Heading>
      <Button
        type="button"
        variant="outline"
        disabled={pending}
        onClick={() => run(() => signIn.google())}
        className={`h-12 gap-3 text-[15px] shadow-xs ${OUTLINE}`}
      >
        <GoogleIcon />
        Continue with Google
      </Button>
      <div className="flex items-center gap-3.5 text-xs font-medium tracking-widest text-muted-foreground uppercase">
        <span className="h-px flex-1 bg-border" />
        or
        <span className="h-px flex-1 bg-border" />
      </div>
      <form onSubmit={sendCode} className="flex flex-col gap-4.5">
        <div className="flex flex-col gap-2">
          <Label htmlFor="email">Email</Label>
          <div className="relative">
            <MailIcon className={ICON} />
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              defaultValue={email}
              className={FIELD}
              required
            />
          </div>
        </div>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <Button type="submit" disabled={pending} className={PRIMARY}>
          {pending ? "Sending…" : "Continue with email"}
          <ArrowRightIcon />
        </Button>
      </form>
      <p className="text-sm text-muted-foreground">New here? Signing in creates your account.</p>
    </div>
  );
}

const ICON = "pointer-events-none absolute top-1/2 left-4 size-4.5 -translate-y-1/2 text-faint";
const FIELD =
  "h-12 rounded-lg bg-card pl-11 text-[15px] shadow-xs transition-[border-color,box-shadow] duration-150 placeholder:text-[#6e6e7a] focus-visible:border-brand focus-visible:ring-4 focus-visible:ring-brand/14 md:text-[15px] dark:bg-[#0e0e12] dark:placeholder:text-[#85858f] dark:focus-visible:ring-brand/20";
// Hover: the primary button fades a little and its arrow nudges right.
const PRIMARY =
  "h-12 gap-2 text-[15px] font-semibold transition-opacity duration-150 hover:bg-primary hover:opacity-88 [&_svg]:transition-transform [&_svg]:duration-200 hover:[&_svg]:translate-x-[3px]";
export const OUTLINE =
  "bg-card transition-[background-color,border-color] duration-150 hover:border-[#d4d4db] hover:bg-accent dark:border-border dark:bg-card dark:hover:border-[#34343d] dark:hover:bg-accent";

function Heading({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2.5">
      <h1 className="font-heading text-[34px] leading-[1.1] font-semibold tracking-tight">
        {title}
      </h1>
      <p className="text-[15px] leading-relaxed text-muted-foreground">{children}</p>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4.5">
      <path
        fill="#4285F4"
        d="M23.5 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.45a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.57-5.17 3.57-8.81Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.07 7.94-2.91l-3.88-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.28v3.1A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.29 14.29A7.2 7.2 0 0 1 4.91 12c0-.8.14-1.57.38-2.29v-3.1H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.39l4.01-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.61l4.01 3.1C6.23 6.88 8.88 4.77 12 4.77Z"
      />
    </svg>
  );
}
