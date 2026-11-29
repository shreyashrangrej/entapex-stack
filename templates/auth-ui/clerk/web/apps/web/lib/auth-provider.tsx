import { ClerkProvider } from "@clerk/nextjs";
import type { ReactNode } from "react";
import { SetupNotice } from "@/components/setup-notice";

/** Clerk for the whole app. Shows setup steps until the keys are in apps/web/.env. */
export function AuthProvider({ children }: { children: ReactNode }) {
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
    return (
      <SetupNotice
        service="Clerk"
        variables={["NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY", "CLERK_SECRET_KEY"]}
        help="Copy both from the Clerk dashboard → Configure → API keys. For this sign-in form, set email as the only required field and turn on Email verification code and Google (User & authentication)."
      />
    );
  }
  return (
    <ClerkProvider>
      {children}
      {/* Clerk shows its bot check (a CAPTCHA) here when a new account signs up. */}
      <div id="clerk-captcha" className="fixed bottom-4 left-1/2 -translate-x-1/2" />
    </ClerkProvider>
  );
}
