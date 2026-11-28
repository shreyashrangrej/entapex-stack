"use client";

import {
  type ConfigField,
  DEFAULT_CONFIG,
  fromSearchParams,
  isQuestionVisible,
  QUESTIONS,
  type StackConfig,
  selectChoice,
  toCommand,
  toProjectName,
  toSearchParams,
} from "@entapex/stack-config";
import { Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { CommandPanel } from "./command-panel";
import { OptionRow, Row } from "./option-row";

async function copyText(text: string, message: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(message);
    return true;
  } catch {
    toast.error("Copy was blocked. Select the text and copy it yourself.");
    return false;
  }
}

export function StackBuilder() {
  const [config, setConfig] = useState<StackConfig>(DEFAULT_CONFIG);
  const [nameDraft, setNameDraft] = useState(DEFAULT_CONFIG.name);
  const [short, setShort] = useState(false);
  const ready = useRef(false);

  // Read a shared setup from the URL once, on load.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.size > 0) {
      const fromUrl = fromSearchParams(params);
      setConfig(fromUrl);
      setNameDraft(fromUrl.name);
    }
    ready.current = true;
  }, []);

  // Keep the URL in sync so the page can be shared.
  useEffect(() => {
    if (!ready.current) return;
    const query = toSearchParams(config).toString();
    const url = `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`;
    window.history.replaceState(null, "", url);
  }, [config]);

  function pick(field: ConfigField, choiceId: string) {
    const result = selectChoice(config, field, choiceId);
    if (result.blocked) toast.info(result.blocked);
    else setConfig(result.config);
  }

  function rename(value: string) {
    setNameDraft(value);
    setConfig((c) => ({ ...c, name: toProjectName(value) || DEFAULT_CONFIG.name }));
  }

  function reset() {
    setConfig(DEFAULT_CONFIG);
    setNameDraft(DEFAULT_CONFIG.name);
    toast.success("Back to the defaults");
  }

  const command = toCommand(config, { minimal: short });
  const nameChanged = nameDraft.trim() !== "" && nameDraft !== config.name;
  const nameQuestion = QUESTIONS.find((q) => q.field === "name");

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_26rem] lg:items-start">
      <div className="divide-y-2 divide-background rounded-2xl bg-surface">
        <Row
          label={nameQuestion?.title ?? "Project name"}
          htmlFor="project-name"
          note={
            nameChanged ? (
              <>
                Will be created as <code className="font-mono text-foreground">{config.name}</code>
              </>
            ) : (
              nameQuestion?.hint
            )
          }
        >
          <div className="flex h-9 max-w-xs items-center rounded-full bg-background px-1 font-mono text-[13px] focus-within:ring-3 focus-within:ring-ring/50">
            <span className="pl-2.5 text-muted-foreground select-none">~/</span>
            <input
              id="project-name"
              value={nameDraft}
              onChange={(e) => rename(e.target.value)}
              spellCheck={false}
              autoComplete="off"
              maxLength={60}
              className="h-full min-w-0 flex-1 bg-transparent pr-2.5 outline-none"
            />
          </div>
        </Row>
        {QUESTIONS.map((question) => {
          if (question.field === "name" || !isQuestionVisible(question.field, config)) return null;
          return (
            <OptionRow key={question.field} question={question} config={config} onPick={pick} />
          );
        })}
        {/* On phones the full command sits below every option, so keep a copy bar in reach. */}
        <div className="sticky bottom-3 z-10 mx-3 mb-3 flex items-center gap-2 rounded-full !border-t-0 bg-zinc-950 py-1.5 pr-1.5 pl-4 font-mono text-xs text-zinc-300 shadow-xl lg:hidden">
          <span className="select-none text-zinc-600">$</span>
          <code className="min-w-0 flex-1 truncate">{command}</code>
          <button
            type="button"
            onClick={() => copyText(command, "Command copied")}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full bg-zinc-100 px-3.5 font-sans text-xs font-medium text-zinc-950"
          >
            <Copy className="size-3.5" /> Copy
          </button>
        </div>
      </div>

      <aside
        aria-label="Your command"
        className="overflow-hidden rounded-2xl bg-zinc-950 ring-zinc-800 dark:ring-1 lg:sticky lg:top-20"
      >
        <div>
          <CommandPanel
            config={config}
            short={short}
            onShortChange={setShort}
            onCopy={() => copyText(command, "Command copied")}
            onShare={() => copyText(window.location.href, "Link to this setup copied")}
            onReset={reset}
          />
        </div>
      </aside>
    </div>
  );
}
