"use client";

import { useAuth, useAccessToken as useWorkosToken } from "@workos-inc/authkit-nextjs/components";
import { useCallback } from "react";
import { sendCode, verifyCode } from "./sign-in-actions";

/** The signed-in user, the same shape for every auth provider. */
export interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  image: string | null;
}

/** The signed-in user, from WorkOS. Pages use this instead of talking to WorkOS. */
export function useSession() {
  const { user, loading, signOut } = useAuth();
  const sessionUser: SessionUser | null = user
    ? {
        id: user.id,
        name: [user.firstName, user.lastName].filter(Boolean).join(" ") || null,
        email: user.email,
        image: user.profilePictureUrl ?? null,
      }
    : null;
  return {
    isPending: loading,
    user: sessionUser,
    signOut: async () => {
      await signOut({ returnTo: "/" });
    },
  };
}

/**
 * Sign-in for components/sign-in-form.tsx: a one-time code by email (WorkOS Magic Auth), or
 * Google. Each function returns an error message, or null when it worked.
 */
export function useSignIn() {
  const { refreshAuth } = useAuth();
  return {
    sendCode,
    verifyCode: async (email: string, code: string) => {
      const problem = await verifyCode(email, code);
      if (!problem) await refreshAuth();
      return problem;
    },
    google: async () => {
      // A full page load: WorkOS sends the browser to Google and back to /callback.
      window.location.assign("/auth/google");
      return null;
    },
    /** Where the code shows up. */
    codeHint:
      process.env.NODE_ENV === "production"
        ? ""
        : "WorkOS emails the code. While developing, it's also printed in the terminal running pnpm dev.",
  };
}

/** A fresh WorkOS access token for calling the backend, or null when signed out. */
export function useAccessToken() {
  const { getAccessToken } = useWorkosToken();
  return useCallback(async () => (await getAccessToken()) ?? null, [getAccessToken]);
}
