import {
  type ConfigField,
  choiceState,
  FLAG_NAMES,
  type Question,
  type StackConfig,
  visibleChoices,
} from "@entapex/stack-config";
import { Check, Lock, Plus } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** One question as a single row: label and flag on the left, choices as chips on the right. */
export function OptionRow({
  question,
  config,
  onPick,
}: {
  question: Question;
  config: StackConfig;
  onPick: (field: ConfigField, choiceId: string) => void;
}) {
  const multi = question.kind === "multi";
  const choices = visibleChoices(question.field, config);
  const selected = choices.find((c) => config[question.field] === c.id);

  return (
    <Row
      label={question.title}
      flag={question.field === "name" ? undefined : FLAG_NAMES[question.field]}
      note={multi ? question.hint : (selected?.description ?? question.hint)}
    >
      <fieldset aria-label={question.title} className="m-0 flex flex-wrap gap-1.5 border-0 p-0">
        {choices.map((choice) => {
          const state = choiceState(config, question.field, choice);
          const fixed = choice.locked || (state.selected && state.disabled);
          return (
            <button
              key={choice.id}
              type="button"
              title={state.note ? `${choice.description} · ${state.note}` : choice.description}
              aria-pressed={state.selected}
              aria-disabled={state.disabled || undefined}
              onClick={() => onPick(question.field, choice.id)}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-[13px] font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                state.selected
                  ? fixed
                    ? "cursor-default border-transparent bg-muted text-foreground"
                    : "border-foreground bg-foreground text-background"
                  : "bg-background text-muted-foreground hover:border-foreground/30 hover:text-foreground",
                choice.soon &&
                  "cursor-not-allowed border-dashed text-muted-foreground/60 hover:border-border hover:text-muted-foreground/60",
              )}
            >
              {multi && !choice.soon && <ChipIcon selected={state.selected} fixed={fixed} />}
              {choice.label}
              {choice.soon && (
                <span className="font-mono text-[10px] tracking-wider uppercase">soon</span>
              )}
            </button>
          );
        })}
      </fieldset>
    </Row>
  );
}

function ChipIcon({ selected, fixed }: { selected: boolean; fixed: boolean }) {
  if (fixed) return <Lock className="size-3 text-muted-foreground" aria-hidden="true" />;
  if (selected) return <Check className="size-3.5" strokeWidth={2.5} aria-hidden="true" />;
  return <Plus className="size-3.5 opacity-60" aria-hidden="true" />;
}

export function Row({
  label,
  flag,
  note,
  htmlFor,
  children,
}: {
  label: string;
  flag?: string;
  note?: ReactNode;
  htmlFor?: string;
  children: ReactNode;
}) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-2.5 px-4 py-4 animate-in fade-in duration-300 sm:grid-cols-[9.5rem_minmax(0,1fr)] sm:gap-5 sm:px-6">
      <div className="flex items-baseline justify-between gap-3 sm:grid sm:content-start sm:gap-0.5 sm:pt-1.5">
        {htmlFor ? (
          <label htmlFor={htmlFor} className="text-sm font-medium">
            {label}
          </label>
        ) : (
          <span className="text-sm font-medium">{label}</span>
        )}
        {flag && <code className="font-mono text-[11px] text-muted-foreground">--{flag}</code>}
      </div>
      <div className="grid min-w-0 gap-2">
        {children}
        {note && <p className="text-xs text-muted-foreground">{note}</p>}
      </div>
    </div>
  );
}
