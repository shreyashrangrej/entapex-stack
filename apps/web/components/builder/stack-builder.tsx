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
import { Copy, Link2, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { QuestionCard } from "./question-card";
import { StackSummary } from "./stack-summary";

async function copyText(text: string, message: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(message);
  } catch {
    toast.error("Copy was blocked. Select the text and copy it yourself.");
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

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:items-start">
      <div className="grid gap-4">
        {QUESTIONS.map((question) => {
          if (question.field === "name") {
            return (
              <Card key="name">
                <CardHeader>
                  <CardTitle className="text-base">
                    <Label htmlFor="project-name">{question.title}</Label>
                  </CardTitle>
                  <CardDescription>{question.hint}</CardDescription>
                </CardHeader>
                <CardContent className="grid gap-2">
                  <Input
                    id="project-name"
                    value={nameDraft}
                    onChange={(e) => rename(e.target.value)}
                    spellCheck={false}
                    autoComplete="off"
                    maxLength={60}
                    className="font-mono"
                  />
                  {nameChanged && (
                    <p className="text-xs text-muted-foreground">
                      Will be created as <code className="font-mono">{config.name}</code>
                    </p>
                  )}
                </CardContent>
              </Card>
            );
          }
          if (!isQuestionVisible(question.field, config)) return null;
          return (
            <QuestionCard key={question.field} question={question} config={config} onPick={pick} />
          );
        })}
      </div>

      <div className="grid gap-4 lg:sticky lg:top-20">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Your command</CardTitle>
            <CardDescription>
              Run it where you keep your projects. Needs Node 22+ and pnpm 12+.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3">
            <pre className="overflow-x-auto rounded-lg bg-zinc-950 p-4 font-mono text-[13px] leading-relaxed whitespace-pre-wrap break-all text-zinc-100">
              <span className="select-none text-zinc-500">$ </span>
              {command}
            </pre>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Label className="cursor-pointer gap-2 text-sm font-normal">
                <Switch checked={short} onCheckedChange={(checked) => setShort(checked)} />
                Only changed options
              </Label>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => copyText(window.location.href, "Link to this setup copied")}
                >
                  <Link2 /> Share
                </Button>
                <Button size="sm" onClick={() => copyText(command, "Command copied")}>
                  <Copy /> Copy
                </Button>
              </div>
            </div>
            <div className="flex items-center justify-between gap-3 border-t pt-3">
              <p className="text-xs text-muted-foreground">
                The CLI runs from source today and goes on npm at launch.
              </p>
              <Button variant="ghost" size="sm" onClick={reset}>
                <RotateCcw /> Reset
              </Button>
            </div>
          </CardContent>
        </Card>
        <StackSummary config={config} />
      </div>
    </div>
  );
}
