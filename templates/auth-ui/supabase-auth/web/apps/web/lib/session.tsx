"use client";

import type { Session } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { useSupabase } from "./supabase";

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
  return {
    isPending: session === undefined,
    user: user ? { name: String(user.user_metadata.name ?? ""), email: user.email ?? "" } : null,
    signOut: async () => {
      await supabase.auth.signOut();
    },
  };
}

/** Email and password sign-in for components/auth-form.tsx. Returns an error or null. */
export function usePasswordAuth() {
  const supabase = useSupabase();
  return {
    identifier: "email" as "email" | "username",
    signIn: async ({ identifier, password }: { identifier: string; password: string }) =>
      (await supabase.auth.signInWithPassword({ email: identifier, password })).error?.message ??
      null,
    signUp: async ({
      name,
      identifier,
      password,
    }: {
      name: string;
      identifier: string;
      password: string;
    }) => {
      const { data, error } = await supabase.auth.signUp({
        email: identifier,
        password,
        options: { data: { name } },
      });
      if (error) return error.message;
      // Email confirmation is on (hosted projects default to it): there is no session yet.
      if (!data.session) return "Check your email to confirm your account, then sign in.";
      return null;
    },
  };
}
