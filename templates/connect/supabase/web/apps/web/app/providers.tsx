"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";
import { SetupNotice } from "@/components/setup-notice";
import { useAuthToken } from "@/lib/auth-token";
import { SupabaseProvider, supabaseConfigured } from "@/lib/supabase";

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());
  const accessToken = useAuthToken();

  if (!supabaseConfigured) {
    return (
      <SetupNotice
        service="Supabase"
        variables={["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"]}
        help="Find both under Project Settings → API keys, or run `supabase status` for the local stack."
      />
    );
  }
  return (
    <QueryClientProvider client={queryClient}>
      <SupabaseProvider accessToken={accessToken}>{children}</SupabaseProvider>
    </QueryClientProvider>
  );
}
