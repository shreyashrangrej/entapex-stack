"use client";

import { useAuth, useAccessToken as useWorkosToken } from "@workos-inc/authkit-nextjs/components";
import { useCallback } from "react";

/** The signed-in user, from WorkOS. Pages use this instead of talking to WorkOS. */
export function useSession() {
  const { user, loading, signOut } = useAuth();
  return {
    isPending: loading,
    user: user
      ? { name: [user.firstName, user.lastName].filter(Boolean).join(" "), email: user.email }
      : null,
    signOut: async () => {
      await signOut({ returnTo: "/" });
    },
  };
}

/** A fresh WorkOS access token for calling the backend, or null when signed out. */
export function useAccessToken() {
  const { getAccessToken } = useWorkosToken();
  return useCallback(async () => (await getAccessToken()) ?? null, [getAccessToken]);
}
