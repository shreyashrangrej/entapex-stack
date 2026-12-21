"use client";

import { MoonIcon, SunIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useThemeSwitch } from "@/hooks/use-theme-switch";

/** Switches between light and dark. Settings can also follow the device. */
export function ThemeToggleButton() {
  const { resolvedTheme, switchTo } = useThemeSwitch();
  return (
    <Button
      variant="ghost"
      size="icon-lg"
      aria-label="Switch between light and dark"
      title="Switch between light and dark"
      onClick={(event) => switchTo(resolvedTheme === "dark" ? "light" : "dark", event)}
      className="rounded-full transition duration-200 active:scale-90 hover:bg-foreground/7 dark:hover:bg-foreground/7 max-md:size-11"
    >
      <MoonIcon className="dark:hidden" />
      <SunIcon className="hidden dark:block" />
    </Button>
  );
}
