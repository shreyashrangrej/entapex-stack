import { cookies } from "next/headers";
import { type ReactNode, Suspense } from "react";
import { DashboardShell } from "@/components/dashboard-shell";

/** Every page in app/(dashboard) gets the sidebar. */
export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense>
      <Shell>{children}</Shell>
    </Suspense>
  );
}

async function Shell({ children }: { children: ReactNode }) {
  // The sidebar saves whether it is folded, so a reload keeps it that way.
  const open = (await cookies()).get("sidebar_state")?.value !== "false";
  return <DashboardShell defaultOpen={open}>{children}</DashboardShell>;
}
