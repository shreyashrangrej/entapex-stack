import {
  useAuth,
  useClerk,
  useSignIn as useClerkSignIn,
  useSignUp,
  useSSO,
  useUser,
} from "@clerk/expo";
import * as AuthSession from "expo-auth-session";
import * as WebBrowser from "expo-web-browser";
import { useCallback, useRef } from "react";

// Finishes the Google sign-in when the browser hands control back to the app.
WebBrowser.maybeCompleteAuthSession();

/** The signed-in user, the same shape for every auth provider. */
export interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  image: string | null;
}

/** The signed-in user, from Clerk. Screens use this instead of talking to Clerk. */
export function useSession() {
  const { isLoaded, user } = useUser();
  const { signOut } = useClerk();
  return {
    isPending: !isLoaded,
    user: user
      ? ({
          id: user.id,
          name: user.fullName || null,
          email: user.primaryEmailAddress?.emailAddress ?? null,
          image: user.hasImage ? user.imageUrl : null,
        } satisfies SessionUser)
      : null,
    signOut: async () => {
      await signOut();
    },
  };
}

/** A fresh Clerk session token for calling the backend, or null when signed out. */
export function useAccessToken() {
  const { getToken } = useAuth();
  return useCallback(() => getToken(), [getToken]);
}

type ClerkFailure = {
  message?: string;
  longMessage?: string;
  code?: string;
  /** API errors list the specific problems here. */
  errors?: { code?: string; longMessage?: string; message?: string }[];
};
type ClerkResult = { error: ClerkFailure | null };

const message = (r: ClerkResult) =>
  r.error
    ? (r.error.errors?.[0]?.longMessage ??
      r.error.longMessage ??
      r.error.message ??
      "Something went wrong.")
    : null;

/** True when Clerk has no account for the email: then we sign up instead. */
const accountNotFound = (error: ClerkFailure) =>
  error.code === "form_identifier_not_found" ||
  Boolean(error.errors?.some((e) => e.code === "form_identifier_not_found"));

/**
 * Sign-in for components/sign-in-form.tsx: a one-time code by email, or Google in the browser,
 * through Clerk's own API. An email Clerk doesn't know yet signs up with the same code.
 * Each function returns an error message, or null when it worked.
 */
export function useSignIn() {
  const { signIn } = useClerkSignIn();
  const { signUp } = useSignUp();
  const { startSSOFlow } = useSSO();
  const mode = useRef<"sign-in" | "sign-up">("sign-in");

  return {
    sendCode: async (email: string) => {
      const attempt = await signIn.emailCode.sendCode({ emailAddress: email });
      if (!attempt.error) {
        mode.current = "sign-in";
        return null;
      }
      if (!accountNotFound(attempt.error)) return message(attempt);
      const created = await signUp.create({ emailAddress: email });
      if (created.error) return message(created);
      mode.current = "sign-up";
      return message(await signUp.verifications.sendEmailCode());
    },
    verifyCode: async (_email: string, code: string) => {
      if (mode.current === "sign-in") {
        const verified = await signIn.emailCode.verifyCode({ code });
        if (verified.error) return message(verified);
        if (signIn.status !== "complete")
          return "Clerk needs another step to sign in. Check your Clerk settings.";
        return message(await signIn.finalize());
      }
      const verified = await signUp.verifications.verifyEmailCode({ code });
      if (verified.error) return message(verified);
      if (signUp.status !== "complete")
        return "Clerk asks new accounts for more than an email. In the Clerk dashboard, make email the only required field (see the README).";
      return message(await signUp.finalize());
    },
    google: async () => {
      try {
        const { createdSessionId, setActive } = await startSSOFlow({
          strategy: "oauth_google",
          redirectUrl: AuthSession.makeRedirectUri(),
        });
        if (createdSessionId && setActive) await setActive({ session: createdSessionId });
        return null;
      } catch (error) {
        return error instanceof Error ? error.message : "Google sign-in didn't finish. Try again.";
      }
    },
    /** Where to find codes while testing. */
    codeHint: __DEV__
      ? "Testing? An email like you+clerk_test@example.com always takes the code 424242."
      : "",
  };
}
