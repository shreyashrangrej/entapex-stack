"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { type ReactNode, useRef, useState } from "react";
import { useAuthHeaders } from "@/lib/auth-headers";
import { createApiClient, TRPCProvider } from "@/lib/trpc";

export function Providers({ children }: { children: ReactNode }) {
  const authHeaders = useAuthHeaders();
  const latest = useRef(authHeaders);
  latest.current = authHeaders;
  const [queryClient] = useState(() => new QueryClient());
  const [apiClient] = useState(() => createApiClient(() => latest.current()));

  return (
    <QueryClientProvider client={queryClient}>
      <TRPCProvider trpcClient={apiClient} queryClient={queryClient}>
        {children}
      </TRPCProvider>
    </QueryClientProvider>
  );
}
