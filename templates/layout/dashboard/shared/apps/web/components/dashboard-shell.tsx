"use client";

import { SearchIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, useState } from "react";
import "@/app/(dashboard)/dashboard.css";
import { CommandMenu } from "@/components/command-menu";
import { ThemeToggleButton } from "@/components/theme-toggle-button";
import { Button } from "@/components/ui/button";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { NAVIGATION, type NavItem } from "@/lib/navigation";
import { stack } from "@/lib/stack";

/**
 * The frame around every page in app/(dashboard): a sidebar that folds to icons (a slide-in menu
 * on phones), and the page beside it. What's in the sidebar comes from lib/navigation.ts.
 */
export function DashboardShell({
  defaultOpen,
  footer,
  children,
}: {
  defaultOpen: boolean;
  /** The bottom of the sidebar. */
  footer?: ReactNode;
  children: ReactNode;
}) {
  const current = closest(usePathname());
  const [searching, setSearching] = useState(false);

  return (
    <TooltipProvider>
      <SidebarProvider defaultOpen={defaultOpen}>
        <Sidebar variant="inset" collapsible="icon">
          <SidebarHeader className="gap-3 group-data-[collapsible=icon]:items-center group-data-[collapsible=icon]:px-0">
            <div className="flex items-center gap-1 group-data-[collapsible=icon]:flex-col">
              <Link
                href="/"
                aria-label={stack.name}
                className="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl p-1 font-heading text-[1.125rem] font-bold tracking-[-0.03em]"
              >
                <span
                  aria-hidden="true"
                  className="flex size-8 shrink-0 items-center justify-center rounded-[0.625rem] bg-brand text-base text-brand-foreground uppercase"
                >
                  {stack.name.slice(0, 1)}
                </span>
                <span className="truncate group-data-[collapsible=icon]:hidden">{stack.name}</span>
              </Link>
              <ThemeToggleButton />
              <SidebarTrigger className="size-9 rounded-full hover:bg-foreground/7 max-md:hidden dark:hover:bg-foreground/7" />
            </div>
            <SearchButton onClick={() => setSearching(true)} />
          </SidebarHeader>
          <SidebarContent>
            <nav aria-label="Main" className="flex flex-1 flex-col gap-2">
              {NAVIGATION.map((group) => (
                <SidebarGroup key={group.title} className="last:mt-auto">
                  <SidebarGroupLabel className="px-3 text-[0.8125rem] font-medium text-muted-foreground">
                    {group.title}
                  </SidebarGroupLabel>
                  <SidebarMenu className="gap-0.5">
                    {group.items.map((item) => (
                      <SidebarMenuItem key={item.href}>
                        <NavLink item={item} active={item === current} />
                      </SidebarMenuItem>
                    ))}
                  </SidebarMenu>
                </SidebarGroup>
              ))}
            </nav>
          </SidebarContent>
          {footer && <SidebarFooter>{footer}</SidebarFooter>}
        </Sidebar>

        <SidebarInset className="min-w-0 bg-sidebar md:m-0! md:rounded-none! md:shadow-none!">
          <div className="flex items-center gap-1 p-3 pb-0 md:hidden">
            <SidebarTrigger className="mr-auto size-11 rounded-full" />
            <Button
              variant="ghost"
              aria-label="Search"
              onClick={() => setSearching(true)}
              className="size-11 rounded-full"
            >
              <SearchIcon />
            </Button>
            <ThemeToggleButton />
          </div>
          {children}
        </SidebarInset>
        <CommandMenu open={searching} onOpenChange={setSearching} />
      </SidebarProvider>
    </TooltipProvider>
  );
}

function SearchButton({ onClick }: { onClick: () => void }) {
  const { setOpenMobile } = useSidebar();
  return (
    <button
      type="button"
      onClick={() => {
        setOpenMobile(false);
        onClick();
      }}
      className="flex h-10 cursor-pointer items-center gap-2.5 rounded-xl bg-foreground/6 px-3 text-sm text-muted-foreground transition duration-200 group-data-[collapsible=icon]:size-10 group-data-[collapsible=icon]:justify-center hover:bg-foreground/10 hover:text-foreground active:scale-[0.98] max-md:h-12"
    >
      <SearchIcon className="size-4 shrink-0" />
      <span className="flex-1 text-left group-data-[collapsible=icon]:sr-only">Search</span>
      <kbd className="font-sans text-xs group-data-[collapsible=icon]:hidden max-md:hidden">
        Ctrl K
      </kbd>
    </button>
  );
}

function NavLink({ item, active }: { item: NavItem; active: boolean }) {
  const { setOpenMobile } = useSidebar();
  const Icon = item.icon;
  return (
    <SidebarMenuButton
      isActive={active}
      tooltip={item.title}
      className="h-9.5 gap-2.5 rounded-xl px-3 text-[0.9375rem] transition duration-200 group-data-[collapsible=icon]:mx-auto group-data-[collapsible=icon]:size-10! group-data-[collapsible=icon]:justify-center hover:bg-foreground/6 hover:text-foreground active:scale-[0.98] data-active:text-foreground data-active:[&_svg]:text-brand max-md:h-12"
      render={
        <Link
          href={item.href}
          aria-current={active ? "page" : undefined}
          onClick={() => setOpenMobile(false)}
        />
      }
    >
      <Icon />
      <span>{item.title}</span>
    </SidebarMenuButton>
  );
}

/** The link that fits the current path best: /settings/appearance wins over /settings. */
function closest(pathname: string): NavItem | undefined {
  return NAVIGATION.flatMap((group) => group.items)
    .filter(({ href }) => pathname === href || (href !== "/" && pathname.startsWith(`${href}/`)))
    .sort((a, b) => b.href.length - a.href.length)[0];
}
