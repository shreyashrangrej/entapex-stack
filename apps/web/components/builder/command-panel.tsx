"use client";

import { CREATE_COMMAND, type StackConfig, toFlagPairs } from "@entapex/stack-config";
import { Check, Copy, Link2, RotateCcw } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { ProjectTree } from "./project-tree";

/** The terminal side of the picker: the live command, its actions and the project it makes. */
export function CommandPanel({
  config,
  short,
  onShortChange,
  onCopy,
  onShare,
  onReset,
}: {
  config: StackConfig;
  short: boolean;
  onShortChange: (short: boolean) => void;
  onCopy: () => Promise<boolean>;
  onShare: () => void;
  onReset: () => void;
}) {
  const pairs = toFlagPairs(config, { minimal: short });
  const [copied, setCopied] = useState(false);
  // Flash lines that change, but not everything on first paint.
  const [live, setLive] = useState(false);
  useEffect(() => setLive(true), []);

  async function copy() {
    if (await onCopy()) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }
  }

  return (
    <div className="flex flex-col text-zinc-100">
      <div className="flex items-center justify-between gap-3 border-b border-zinc-800 px-4 py-2.5">
        <span className="font-mono text-[11px] text-zinc-500">~/projects</span>
        <fieldset className="m-0 inline-flex gap-0.5 rounded-md border border-zinc-800 p-0.5">
          <legend className="sr-only">Which flags to show</legend>
          {[
            { value: false, label: "All flags" },
            { value: true, label: "Changed" },
          ].map((option) => (
            <button
              key={option.label}
              type="button"
              aria-pressed={short === option.value}
              onClick={() => onShortChange(option.value)}
              className={cn(
                "rounded px-2 py-0.5 font-mono text-[11px] text-zinc-500 transition-colors hover:text-zinc-200",
                short === option.value && "bg-zinc-800 text-zinc-100",
              )}
            >
              {option.label}
            </button>
          ))}
        </fieldset>
      </div>

      {/* Long lines wrap with a hanging indent; <wbr> marks where a list may break. */}
      <pre className="py-4 font-mono text-[12.5px] leading-6 whitespace-normal">
        <div className="pr-4 pl-[calc(1rem+4ch)] -indent-[4ch]">
          <span className="select-none text-zinc-600">$&nbsp;</span>
          {CREATE_COMMAND} <span className="text-white">{config.name}</span>
          <span className="text-zinc-600"> \</span>
        </div>
        {pairs.map(([flag, value]) => (
          <div
            key={`${flag}=${value}`}
            className={cn(
              "pr-4 pl-[calc(1rem+8ch)] -indent-[4ch]",
              live && "animate-[builder-flash_1.4s_ease-out]",
            )}
          >
            <span className="text-violet-400">--{flag}</span>{" "}
            <span className="text-zinc-100">
              {value.split(",").map((part, i) => (
                <span key={part}>
                  {i > 0 && (
                    <>
                      ,<wbr />
                    </>
                  )}
                  {part}
                </span>
              ))}
            </span>
            <span className="text-zinc-600"> \</span>
          </div>
        ))}
        <div className="pr-4 pl-[calc(1rem+8ch)] -indent-[4ch]">
          <span className="text-violet-400">--yes</span>
        </div>
      </pre>

      <div className="flex items-center gap-2 px-4 pb-4">
        <button
          type="button"
          onClick={copy}
          className="inline-flex h-9 flex-1 items-center justify-center gap-2 rounded-md bg-zinc-100 px-4 text-sm font-medium text-zinc-950 transition-opacity hover:opacity-85"
        >
          {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
          {copied ? "Copied" : "Copy command"}
        </button>
        <IconButton label="Copy a link to this setup" onClick={onShare}>
          <Link2 className="size-4" />
        </IconButton>
        <IconButton label="Reset to the defaults" onClick={onReset}>
          <RotateCcw className="size-4" />
        </IconButton>
      </div>

      <div className="border-t border-zinc-800 px-4 py-4">
        <ProjectTree config={config} />
      </div>

      <p className="border-t border-zinc-800 px-4 py-2.5 font-mono text-[11px] text-zinc-500">
        Node 22+ · pnpm 12+ · runs locally, no accounts
      </p>
    </div>
  );
}

function IconButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      className="inline-flex size-9 shrink-0 items-center justify-center rounded-md border border-zinc-800 text-zinc-400 transition-colors hover:border-zinc-700 hover:text-zinc-100"
    >
      {children}
    </button>
  );
}
