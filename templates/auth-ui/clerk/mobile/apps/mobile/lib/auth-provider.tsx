import { ClerkProvider } from "@clerk/expo";
import { tokenCache } from "@clerk/expo/token-cache";
import type { ReactNode } from "react";
import { SetupNotice } from "@/components/setup-notice";

const publishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY;

/** Clerk for the whole app. The session token is kept in the phone's secure storage. */
export function AuthProvider({ children }: { children: ReactNode }) {
  if (!publishableKey) {
    return (
      <SetupNotice
        service="Clerk"
        variables={["EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY"]}
        help="Copy it from the Clerk dashboard → Configure → API keys. For this sign-in form, set email as the only required field and turn on Email verification code and Google (User & authentication)."
      />
    );
  }
  return (
    <ClerkProvider publishableKey={publishableKey} tokenCache={tokenCache}>
      {children}
    </ClerkProvider>
  );
}
