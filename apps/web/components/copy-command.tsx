"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function CopyCommand({
  command,
  variant = "default",
}: {
  command: string;
  /** "inverted" sits on a dark block in light mode (and a light one in dark mode). */
  variant?: "default" | "inverted";
}) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div
      className={cn(
        "flex w-full max-w-xl items-center gap-3 rounded-lg border py-1.5 pr-1.5 pl-4 font-mono text-sm",
        variant === "inverted"
          ? "border-background/15 bg-background/5 text-background"
          : "bg-muted/60 text-foreground",
      )}
    >
      <span className="select-none text-muted-foreground">$</span>
      <code className="min-w-0 flex-1 truncate">{command}</code>
      <Button
        size="icon-sm"
        variant="ghost"
        onClick={copy}
        aria-label={copied ? "Copied" : "Copy command"}
        className={cn(
          variant === "inverted" && "text-background hover:bg-background/10 hover:text-background",
        )}
      >
        {copied ? <Check /> : <Copy />}
      </Button>
    </div>
  );
}
