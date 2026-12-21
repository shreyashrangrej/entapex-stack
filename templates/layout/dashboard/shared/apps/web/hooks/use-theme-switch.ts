import { useTheme } from "next-themes";
import type { MouseEvent } from "react";
import { flushSync } from "react-dom";

/** Changes the theme in one sweep that starts at the clicked button (see dashboard.css). */
export function useThemeSwitch() {
  const { theme, resolvedTheme, setTheme } = useTheme();
  function switchTo(next: string, event?: MouseEvent<HTMLElement>) {
    // Older browsers change the theme at once.
    if (!document.startViewTransition) return setTheme(next);
    const button = event?.currentTarget.getBoundingClientRect();
    const root = document.documentElement.style;
    root.setProperty("--x", button ? `${button.left + button.width / 2}px` : "50%");
    root.setProperty("--y", button ? `${button.top + button.height / 2}px` : "33%");
    document.startViewTransition(() => flushSync(() => setTheme(next)));
  }
  return { theme, resolvedTheme, switchTo };
}
