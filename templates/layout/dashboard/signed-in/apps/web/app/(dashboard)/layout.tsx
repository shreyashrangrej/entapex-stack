import { cookies } from "next/headers";
import { type ReactNode, Suspense } from "react";
import { DashboardShell } from "@/components/dashboard-shell";
import { SidebarUser } from "@/components/sidebar-user";
import { SignedIn } from "@/components/signed-in";

/** Every page in app/(dashboard) gets the sidebar and needs a signed-in user. */
export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense>
      <SignedIn>
        <Shell>{children}</Shell>
      </SignedIn>
    </Suspense>
  );
}

async function Shell({ children }: { children: ReactNode }) {
  // The sidebar saves whether it is folded, so a reload keeps it that way.
  const open = (await cookies()).get("sidebar_state")?.value !== "false";
  return (
    <DashboardShell defaultOpen={open} footer={<SidebarUser />}>
      {children}
    </DashboardShell>
  );
}
