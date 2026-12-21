import type { ConfigField } from "@entapex/stack-config";
import {
  Bot,
  CircleOff,
  FlaskConical,
  Globe,
  LayoutDashboard,
  type LucideIcon,
  Monitor,
  Rocket,
  Scissors,
  Sparkles,
  Square,
} from "lucide-react";
import {
  type SimpleIcon,
  siAndroid,
  siApple,
  siBetterauth,
  siClaude,
  siClerk,
  siCloudflareworkers,
  siConvex,
  siCursor,
  siDocker,
  siDrizzle,
  siGit,
  siGithubcopilot,
  siGooglegemini,
  siNeon,
  siOpencode,
  siSupabase,
  siVercel,
} from "simple-icons";
import { Logo } from "@/components/logo";
import { cn } from "@/lib/utils";

type Mark = SimpleIcon | LucideIcon | "entapex" | { letter: string };

/**
 * Logos for the picker's choices, keyed by field and choice id. Brand marks come from Simple Icons
 * and are drawn in one colour so they sit quietly in the chips. Brands Simple Icons doesn't carry
 * get a letter, and things without a brand (plugins, platforms) get a line icon.
 */
const MARKS: Partial<Record<ConfigField, Record<string, Mark>>> = {
  platforms: { web: Globe, android: siAndroid, ios: siApple, desktop: Monitor },
  layout: { blank: Square, dashboard: LayoutDashboard },
  backend: { drizzle: siDrizzle, supabase: siSupabase, convex: siConvex, none: CircleOff },
  dbHost: { neon: siNeon, supabase: siSupabase },
  auth: {
    "better-auth": siBetterauth,
    clerk: siClerk,
    workos: { letter: "W" },
    "supabase-auth": siSupabase,
    "convex-auth": siConvex,
  },
  agents: {
    "claude-code": siClaude,
    codex: { letter: "C" },
    cursor: siCursor,
    gemini: siGooglegemini,
    copilot: siGithubcopilot,
    opencode: siOpencode,
  },
  hosting: { vercel: siVercel, "cloudflare-workers": siCloudflareworkers, docker: siDocker },
  plugins: {
    core: "entapex",
    skills: Sparkles,
    web: Globe,
    android: siAndroid,
    git: siGit,
    test: FlaskConical,
    release: Rocket,
    autopilot: Bot,
    ponytail: Scissors,
  },
};

export function ChoiceLogo({
  field,
  id,
  className,
}: {
  field: ConfigField;
  id: string;
  className?: string;
}) {
  const mark = MARKS[field]?.[id];
  if (!mark) return null;
  const size = cn("size-3.5 shrink-0", className);

  if (mark === "entapex") return <Logo className={size} />;
  if ("letter" in mark) {
    return (
      <span
        aria-hidden="true"
        className={cn(
          "flex items-center justify-center rounded-[4px] border-[1.5px] border-current font-mono text-[8.5px] leading-none font-bold",
          size,
        )}
      >
        {mark.letter}
      </span>
    );
  }
  if ("path" in mark) {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={size}>
        <path d={mark.path} />
      </svg>
    );
  }
  const Icon = mark;
  return <Icon aria-hidden="true" className={size} strokeWidth={2} />;
}
