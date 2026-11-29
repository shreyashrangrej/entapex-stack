"use client";

import type { Session } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { providerEnabled, useSupabase } from "./supabase";

/** The signed-in user, the same shape for every auth provider. */
export interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  image: string | null;
}

/** The signed-in user, from Supabase Auth. Screens use this instead of talking to Supabase. */
export function useSession() {
  const supabase = useSupabase();
  const [session, setSession] = useState<Session | null | undefined>(undefined);

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, [supabase]);

  const user = session?.user;
  const meta = user?.user_metadata ?? {};
  return {
    isPending: session === undefined,
    user: user
      ? ({
          id: user.id,
          name: (meta.full_name ?? meta.name ?? null) as string | null,
          email: user.email ?? null,
          image: (meta.avatar_url ?? meta.picture ?? null) as string | null,
        } satisfies SessionUser)
      : null,
    signOut: async () => {
      await supabase.auth.signOut();
    },
  };
}

/**
 * Sign-in for components/sign-in-form.tsx: a one-time code by email, or Google.
 * Each function returns an error message, or null when it worked.
 */
export function useSignIn() {
  const supabase = useSupabase();
  return {
    sendCode: async (email: string) =>
      (await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: true } })).error
        ?.message ?? null,
    verifyCode: async (email: string, code: string) => {
      const { error } = await supabase.auth.verifyOtp({ email, token: code, type: "email" });
      return error ? "That code didn't work. Check it, or send a new one." : null;
    },
    google: async () => {
      if (!(await providerEnabled("google")))
        return "Google sign-in isn't set up yet. Turn it on in apps/server/supabase/config.toml (see the comment there) or in the Supabase dashboard.";
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: window.location.origin },
      });
      return error?.message ?? null;
    },
    /** Where the code shows up when no email service is set up. */
    codeHint:
      process.env.NODE_ENV === "production"
        ? ""
        : "Running Supabase locally? Your code is in its inbox: http://127.0.0.1:54324",
  };
}
