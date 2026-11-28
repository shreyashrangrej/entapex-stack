"use client";

import { useAuth, useClerk, useUser } from "@clerk/nextjs";
import { useCallback } from "react";

/** The signed-in user, from Clerk. Pages use this instead of talking to Clerk. */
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
