"use client";

import { authClient } from "./auth-client";

/** The signed-in user, from Better Auth. Pages use this instead of talking to Better Auth. */
export function useSession() {
  const { data, isPending } = authClient.useSession();
  return {
    isPending,
    user: data ? { name: data.user.name, email: data.user.email } : null,
    signOut: async () => {
      await authClient.signOut();
    },
  };
}

interface SignUpInput {
  name: string;
  identifier: string;
  password: string;
}

/** Email and password sign-in for the forms in components/auth-form.tsx. Returns an error or null. */
export function usePasswordAuth() {
  const problem = (result: { error: { message?: string } | null }) =>
    result.error ? (result.error.message ?? "Something went wrong. Try again.") : null;
  return {
    identifier: "email" as "email" | "username",
    signIn: async ({ identifier, password }: { identifier: string; password: string }) =>
      problem(await authClient.signIn.email({ email: identifier, password })),
    signUp: async ({ name, identifier, password }: SignUpInput) =>
      problem(await authClient.signUp.email({ name, email: identifier, password })),
  };
}
