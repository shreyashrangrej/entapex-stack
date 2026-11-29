import type { Session } from "@supabase/supabase-js";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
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
 * Sign-in for components/sign-in-form.tsx: a one-time code by email, or Google in the browser.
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
      // Google opens in the browser and comes back to the app's own link with the session.
      const redirectTo = Linking.createURL("/");
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo, skipBrowserRedirect: true },
      });
      if (error || !data.url) return error?.message ?? "Google sign-in didn't start.";
      const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
      if (result.type !== "success") return null;
      const back = new URL(result.url);
      const code = back.searchParams.get("code");
      if (code) return (await supabase.auth.exchangeCodeForSession(code)).error?.message ?? null;
      const tokens = new URLSearchParams(back.hash.slice(1));
      const access_token = tokens.get("access_token");
      const refresh_token = tokens.get("refresh_token");
      if (!access_token || !refresh_token) return "Google sign-in didn't finish. Try again.";
      return (
        (await supabase.auth.setSession({ access_token, refresh_token })).error?.message ?? null
      );
    },
    /** Where the code shows up when no email service is set up. */
    codeHint: __DEV__ ? "Running Supabase locally? Your code is in its inbox at port 54324." : "",
  };
}
