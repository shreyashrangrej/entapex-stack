"use client";

import { LogOutIcon } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { UserAvatar } from "@/components/user-avatar";
import { useSession } from "@/lib/session";

/** Who is signed in, at the bottom of the sidebar: opens the account page, or signs out. */
export function SidebarUser() {
  const { user, signOut } = useSession();
  const { setOpenMobile } = useSidebar();
  if (!user) return null;

  return (
    <SidebarMenu>
      <SidebarMenuItem className="flex items-center gap-1">
        <SidebarMenuButton
          size="lg"
          tooltip="Your account"
          className="min-w-0 flex-1 rounded-xl hover:bg-foreground/6 dark:hover:bg-foreground/6"
          render={<Link href="/settings" onClick={() => setOpenMobile(false)} />}
        >
          <UserAvatar user={user} className="size-8 text-xs" />
          <span className="flex min-w-0 flex-col leading-tight">
            {user.name && <span className="truncate font-semibold">{user.name}</span>}
            <span className="truncate text-xs">{user.email}</span>
          </span>
        </SidebarMenuButton>
        <Button
          variant="ghost"
          size="icon-lg"
          aria-label="Sign out"
          title="Sign out"
          onClick={signOut}
          className="shrink-0 rounded-full hover:bg-foreground/6 dark:hover:bg-foreground/6 group-data-[collapsible=icon]:hidden max-md:size-11"
        >
          <LogOutIcon />
        </Button>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
