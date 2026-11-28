"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export function CopyCommand({ command }: { command: string }) {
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
    <div className="flex w-full max-w-xl items-center gap-2 rounded-lg border bg-zinc-950 py-1.5 pr-1.5 pl-4 font-mono text-sm text-zinc-100">
      <span className="select-none text-zinc-500">$</span>
      <code className="min-w-0 flex-1 truncate">{command}</code>
      <Button
        size="icon-sm"
        variant="ghost"
        onClick={copy}
        aria-label={copied ? "Copied" : "Copy command"}
        className="text-zinc-300 hover:bg-zinc-800 hover:text-white"
      >
        {copied ? <Check /> : <Copy />}
      </Button>
    </div>
  );
}
