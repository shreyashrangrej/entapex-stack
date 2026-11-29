"use client";

import { useSearchContext } from "fumadocs-ui/contexts/search";
import { ThemeSwitch } from "fumadocs-ui/layouts/shared/slots/theme-switch";
import { ArrowRight, Search } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Logo } from "@/components/logo";
import { appName, githubUrl } from "@/lib/shared";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/docs", label: "Docs" },
  { href: "/#builder", label: "Build your stack" },
  { href: "/docs/autopilot", label: "Autopilot" },
  { href: "/scorecard", label: "Scorecard" },
  { href: "/docs/roadmap", label: "Roadmap" },
];

/**
 * The home page's top bar. Same width and soft surfaces as the page under it: no border until
 * the page scrolls, then a quiet blurred background.
 */
export function SiteHeader() {
  const { setOpenSearch } = useSearchContext();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 transition-colors duration-300",
        scrolled ? "bg-background/80 backdrop-blur-xl" : "bg-transparent",
      )}
    >
      <div className="mx-auto flex h-16 w-full max-w-[1400px] items-center gap-6 px-5 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2 font-semibold tracking-tight">
          <Logo className="size-5" />
          {appName}
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-full px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-surface hover:text-foreground"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <Link
            href="/docs"
            className="rounded-full px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground md:hidden"
          >
            Docs
          </Link>
          <button
            type="button"
            onClick={() => setOpenSearch(true)}
            aria-label="Search the docs"
            className="inline-flex h-9 items-center gap-2 rounded-full bg-surface px-3 text-sm text-muted-foreground transition-colors hover:text-foreground lg:w-56"
          >
            <Search className="size-4" />
            <span className="hidden lg:inline">Search docs</span>
            <kbd className="ml-auto hidden rounded-md bg-background px-1.5 py-0.5 font-mono text-[11px] lg:inline">
              ⌘K
            </kbd>
          </button>
          <ThemeSwitch className="h-9 border-0 bg-surface px-1.5" />
          <a
            href={githubUrl}
            aria-label="GitHub"
            className="hidden size-9 items-center justify-center rounded-full bg-surface text-muted-foreground transition-colors hover:text-foreground sm:inline-flex"
          >
            <GitHubIcon />
          </a>
          <Link
            href="/docs/quick-start"
            className="hidden h-9 items-center gap-1.5 rounded-full bg-foreground px-4 text-sm font-medium text-background transition-opacity hover:opacity-85 sm:inline-flex"
          >
            Get started <ArrowRight className="size-3.5" />
          </Link>
        </div>
      </div>
    </header>
  );
}

function GitHubIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden="true">
      <path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.53-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.15.08 1.76 1.19 1.76 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.56-.29-5.25-1.28-5.25-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.38-5.26 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z" />
    </svg>
  );
}
