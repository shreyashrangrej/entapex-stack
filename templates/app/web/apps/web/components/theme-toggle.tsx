"use client";

import { MoonIcon, SunIcon } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

/** A light/dark switch. The first visit follows the device's setting. */
export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  // The server can't know the theme, so the labels wait for the browser; the look comes from
  // the `dark:` classes and is right from the first paint.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const dark = mounted && resolvedTheme === "dark";

  return (
    <button
      type="button"
      aria-label="Dark mode"
      aria-pressed={dark}
      title={dark ? "Switch to light mode" : "Switch to dark mode"}
      onClick={() => setTheme(dark ? "light" : "dark")}
      className="inline-flex h-11 cursor-pointer items-center rounded-full px-0.5"
    >
      <span className="relative block h-8 w-15 rounded-full border bg-[#ededf1] text-faint dark:bg-secondary">
        <SunIcon className="absolute top-2 left-2 size-3.5" />
        <MoonIcon className="absolute top-2 right-2 size-3.5" />
        <span className="absolute top-0.5 left-0.5 flex size-6.5 items-center justify-center rounded-full bg-white text-amber-700 shadow-[0_1px_3px_rgb(0_0_0/18%),0_0_0_0.5px_rgb(0_0_0/6%)] [transition:translate_.28s_cubic-bezier(.2,.8,.2,1),background-color_.2s_ease] dark:translate-x-7 dark:bg-brand dark:text-brand-foreground">
          <SunIcon className="size-3.5 dark:hidden" strokeWidth={2.2} />
          <MoonIcon className="hidden size-3.5 dark:block" strokeWidth={2.2} />
        </span>
      </span>
    </button>
  );
}
