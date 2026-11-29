import { useEffect, useSyncExternalStore } from "react";
import { useEmailCode } from "./email-code";
import * as workos from "./workos";

/** The signed-in user, the same shape for every auth provider. */
export interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  image: string | null;
}

/** The signed-in user, from WorkOS. Screens use this instead of talking to WorkOS. */
export function useSession() {
  const session = useSyncExternalStore(workos.subscribe, workos.current);
  useEffect(() => {
    void workos.load();
  }, []);
  const user = session?.user;
  const sessionUser: SessionUser | null = user
    ? {
        id: user.id,
        name: [user.firstName, user.lastName].filter(Boolean).join(" ") || null,
        email: user.email,
        image: user.profilePictureUrl ?? null,
      }
    : null;
  return { isPending: session === undefined, user: sessionUser, signOut: workos.signOut };
}

/**
 * Sign-in for components/sign-in-form.tsx: a one-time code by email (WorkOS Magic Auth, sent
 * by the backend), or Google in the browser. Each function returns an error message, or null.
 */
export function useSignIn() {
  const emailCode = useEmailCode();
  return {
    sendCode: emailCode.send,
    verifyCode: async (email: string, code: string) => {
      const result = await emailCode.verify(email, code);
      if ("error" in result) return result.error;
      await workos.save(result.tokens);
      return null;
    },
    google: async () => {
      try {
        await workos.signInWithGoogle();
        return null;
      } catch (error) {
        console.warn(error);
        return "Google sign-in didn't work. Check that Google is turned on in the WorkOS dashboard (Authentication → Google) and this app's redirect URI is under Redirects.";
      }
    },
    /** Where the code shows up. */
    codeHint: __DEV__
      ? "WorkOS emails the code. While developing, it's also printed in the terminal running pnpm dev."
      : "",
  };
}

/** A fresh WorkOS access token for calling the backend, or null when signed out. */
export function useAccessToken() {
  return workos.getAccessToken;
}
