"use client";

import { useCallback, useMemo } from "react";
import { useAccessToken, useSession } from "./session";

/** What ConvexProviderWithAuth needs, from the WorkOS session. */
export function useConvexWorkosAuth() {
  const { isPending, user } = useSession();
  const getToken = useAccessToken();
  const signedIn = Boolean(user);
  const fetchAccessToken = useCallback(async () => getToken(), [getToken]);
  return useMemo(
    () => ({ isLoading: isPending, isAuthenticated: signedIn, fetchAccessToken }),
    [isPending, signedIn, fetchAccessToken],
  );
}
