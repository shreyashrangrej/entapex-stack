"use client";

import { DashboardPage } from "@/components/dashboard-page";
import { Setting } from "@/components/setting";
import { Button } from "@/components/ui/button";
import { UserAvatar } from "@/components/user-avatar";
import { useSession } from "@/lib/session";

export default function AccountPage() {
  const { user, signOut } = useSession();
  if (!user) return null;

  return (
    <DashboardPage title="Account" description="Who you are in this app.">
      <Setting title="Profile" description="Comes from the way you signed in.">
        <div className="flex items-center gap-5">
          <UserAvatar user={user} className="size-16 text-2xl" />
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="text-2xl font-semibold tracking-[-0.035em] break-all">
              {user.name ?? user.email}
            </span>
            {user.name && <span className="break-all text-muted-foreground">{user.email}</span>}
          </div>
        </div>
      </Setting>
      <Setting title="User ID" description="Use it to find this person in your database or logs.">
        <p className="font-mono text-sm break-all">{user.id}</p>
      </Setting>
      <Setting title="Session" description="Ends your session in this browser.">
        <Button className="h-10 rounded-full px-5 max-md:h-11" onClick={signOut}>
          Sign out
        </Button>
      </Setting>
    </DashboardPage>
  );
}
