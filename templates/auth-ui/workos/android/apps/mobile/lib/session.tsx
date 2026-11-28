import { useEffect, useSyncExternalStore } from "react";
import * as workos from "./workos";

/** The signed-in user, from WorkOS. Screens use this instead of talking to WorkOS. */
export function useSession() {
  const session = useSyncExternalStore(workos.subscribe, workos.current);
  useEffect(() => {
    void workos.load();
  }, []);
  const user = session?.user;
  return {
    isPending: session === undefined,
    user: user
      ? { name: [user.firstName, user.lastName].filter(Boolean).join(" "), email: user.email }
      : null,
    signOut: workos.signOut,
  };
}

/** A fresh WorkOS access token for calling the backend, or null when signed out. */
export function useAccessToken() {
  return workos.getAccessToken;
}

/** Opens WorkOS's hosted sign-in page in the browser. Resolves to true once signed in. */
export function useHostedSignIn() {
  return workos.signInWithBrowser;
}
