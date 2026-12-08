"use client";

import { MoonIcon, SunIcon } from "lucide-react";
import { useTheme } from "next-themes";

/** A light/dark switch. The first visit follows the device's setting. */
export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const dark = resolvedTheme === "dark";

  // The look comes from the `dark:` classes, so the server and the browser render the same HTML.
  return (
    <button
      type="button"
      aria-label="Dark mode"
      aria-pressed={dark}
      suppressHydrationWarning
      onClick={() => setTheme(dark ? "light" : "dark")}
      className="inline-flex h-11 cursor-pointer items-center rounded-full px-0.5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <span className="relative block h-8 w-15 rounded-full border bg-secondary text-faint">
        <SunIcon className="absolute top-2 left-2 size-3.5" />
        <MoonIcon className="absolute top-2 right-2 size-3.5" />
        <span className="absolute top-0.5 left-0.5 flex size-6.5 items-center justify-center rounded-full bg-white text-amber-700 shadow-sm transition-transform duration-300 dark:translate-x-7 dark:bg-brand dark:text-brand-foreground">
          <SunIcon className="size-3.5 dark:hidden" />
          <MoonIcon className="hidden size-3.5 dark:block" />
        </span>
      </span>
    </button>
  );
}
