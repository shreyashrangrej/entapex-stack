"use client";

import { authClient } from "./auth-client";

/** The signed-in user, the same shape for every auth provider. */
export interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  image: string | null;
}

/** The signed-in user, from Better Auth. Pages use this instead of talking to Better Auth. */
export function useSession() {
  const { data, isPending } = authClient.useSession();
  const user: SessionUser | null = data
    ? {
        id: data.user.id,
        name: data.user.name || null,
        email: data.user.email,
        image: data.user.image ?? null,
      }
    : null;
  return {
    isPending,
    user,
    signOut: async () => {
      await authClient.signOut();
    },
  };
}

type Result = { error: { message?: string; code?: string } | null };

const problem = (result: Result) =>
  result.error ? (result.error.message ?? "Something went wrong. Try again.") : null;

/**
 * Sign-in for components/sign-in-form.tsx: a one-time code by email, or Google.
 * Each function returns an error message, or null when it worked.
 */
export function useSignIn() {
  return {
    sendCode: async (email: string) =>
      problem(await authClient.emailOtp.sendVerificationOtp({ email, type: "sign-in" })),
    verifyCode: async (email: string, code: string) =>
      problem(await authClient.signIn.emailOtp({ email, otp: code })),
    google: async () => {
      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL: window.location.origin,
      });
      if (result.error?.code === "PROVIDER_NOT_FOUND")
        return "Google sign-in isn't set up yet. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to apps/server/.env (see the README), then restart pnpm dev.";
      return problem(result);
    },
    /** Where the code shows up when no email service is set up. */
    codeHint:
      process.env.NODE_ENV === "production"
        ? ""
        : "No email service yet? The code is printed in the terminal running pnpm dev.",
  };
}
