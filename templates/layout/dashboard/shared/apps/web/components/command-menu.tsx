"use client";

import { MonitorIcon, MoonIcon, PanelLeftIcon, SunIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { useSidebar } from "@/components/ui/sidebar";
import { useThemeSwitch } from "@/hooks/use-theme-switch";
import { NAVIGATION } from "@/lib/navigation";

/** Ctrl+K or ⌘K: find a page or an action by typing. */
export function CommandMenu({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const { toggleSidebar } = useSidebar();
  const { switchTo } = useThemeSwitch();

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "k" || !(event.metaKey || event.ctrlKey)) return;
      event.preventDefault();
      onOpenChange(!open);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onOpenChange]);

  function run(action: () => void) {
    onOpenChange(false);
    action();
  }

  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Search"
      description="Find a page or an action"
      className="sm:max-w-xl"
    >
      <Command>
        <CommandInput placeholder="Find a page or an action" />
        <CommandList className="max-h-96">
          <CommandEmpty>Nothing found.</CommandEmpty>
          {NAVIGATION.map((group) => (
            <CommandGroup key={group.title} heading={group.title}>
              {group.items.map(({ title, href, icon: Icon }) => (
                <CommandItem key={href} onSelect={() => run(() => router.push(href))}>
                  <Icon />
                  {title}
                </CommandItem>
              ))}
            </CommandGroup>
          ))}
          <CommandGroup heading="Actions">
            <CommandItem onSelect={() => run(() => switchTo("light"))}>
              <SunIcon />
              Light theme
            </CommandItem>
            <CommandItem onSelect={() => run(() => switchTo("dark"))}>
              <MoonIcon />
              Dark theme
            </CommandItem>
            <CommandItem onSelect={() => run(() => switchTo("system"))}>
              <MonitorIcon />
              Same theme as this device
            </CommandItem>
            <CommandItem onSelect={() => run(toggleSidebar)}>
              <PanelLeftIcon />
              Open or fold the sidebar
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </Command>
    </CommandDialog>
  );
}
