import { authClient } from "./auth-client";

/** The signed-in user, the same shape for every auth provider. */
export interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  image: string | null;
}

/** The signed-in user, from Better Auth. Screens use this instead of talking to Better Auth. */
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
 * Sign-in for components/sign-in-form.tsx: a one-time code by email, or Google in the browser.
 * Each function returns an error message, or null when it worked.
 */
export function useSignIn() {
  return {
    sendCode: async (email: string) =>
      problem(await authClient.emailOtp.sendVerificationOtp({ email, type: "sign-in" })),
    verifyCode: async (email: string, code: string) =>
      problem(await authClient.signIn.emailOtp({ email, otp: code })),
    google: async () => {
      // The Expo plugin opens Google in the browser and brings the session back to the app.
      const result = await authClient.signIn.social({ provider: "google", callbackURL: "/" });
      if (result.error?.code === "PROVIDER_NOT_FOUND")
        return "Google sign-in isn't set up yet. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to the server's .env (see the README).";
      return problem(result);
    },
    /** Where the code shows up when no email service is set up. */
    codeHint: __DEV__
      ? "No email service yet? The code is printed in the terminal running pnpm dev."
      : "",
  };
}
