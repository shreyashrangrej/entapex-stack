import { ConvexAuthProvider } from "@convex-dev/auth/react";
import * as SecureStore from "expo-secure-store";
import type { ReactNode } from "react";
import { SetupNotice } from "@/components/setup-notice";
import { convex, convexConfigured } from "@/lib/convex";

/** Keeps the Convex Auth session in the phone's secure storage. */
const storage = {
  getItem: SecureStore.getItemAsync,
  setItem: SecureStore.setItemAsync,
  removeItem: SecureStore.deleteItemAsync,
};

/** Convex with Convex Auth. */
export function Providers({ children }: { children: ReactNode }) {
  if (!convexConfigured) {
    return (
      <SetupNotice
        service="Convex"
        variables={["EXPO_PUBLIC_CONVEX_URL"]}
        help="`pnpm dev` runs a local Convex deployment at http://127.0.0.1:3210."
      />
    );
  }
  return (
    <ConvexAuthProvider client={convex} storage={storage}>
      {children}
    </ConvexAuthProvider>
  );
}
