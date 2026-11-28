import { useAuth, useClerk, useUser } from "@clerk/expo";
import { useHostedAuth } from "@clerk/expo/hosted-auth";
import { useCallback } from "react";

/** The signed-in user, from Clerk. Screens use this instead of talking to Clerk. */
export function useSession() {
  const { isLoaded, user } = useUser();
  const { signOut } = useClerk();
  return {
    isPending: !isLoaded,
    user: user
      ? { name: user.fullName ?? "", email: user.primaryEmailAddress?.emailAddress ?? "" }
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

/** Opens Clerk's hosted sign-in page in the browser. Resolves to true once signed in. */
export function useHostedSignIn() {
  const { startHostedAuth } = useHostedAuth();
  return async (mode: "sign-in" | "sign-up") => {
    const { createdSessionId } = await startHostedAuth({ mode });
    return Boolean(createdSessionId);
  };
}
