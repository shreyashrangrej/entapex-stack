import {
  type ConfigField,
  choiceState,
  FLAG_NAMES,
  type Question,
  type StackConfig,
  visibleChoices,
} from "@entapex/stack-config";
import { Check, Lock } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { ChoiceLogo } from "./choice-logo";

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
                "inline-flex h-8 items-center gap-2 rounded-full border border-transparent px-3 text-[13px] font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                state.selected
                  ? fixed
                    ? "cursor-default bg-foreground/10 text-foreground"
                    : "bg-foreground text-background"
                  : "bg-background text-muted-foreground hover:text-foreground",
                choice.soon &&
                  "cursor-not-allowed border-dashed border-foreground/15 bg-transparent text-muted-foreground/60 hover:text-muted-foreground/60",
              )}
            >
              <ChoiceLogo field={question.field} id={choice.id} />
              {choice.label}
              {choice.soon && (
                <span className="font-mono text-[10px] tracking-wider uppercase">soon</span>
              )}
              {multi && !choice.soon && <ChipState selected={state.selected} fixed={fixed} />}
            </button>
          );
        })}
      </fieldset>
    </Row>
  );
}

/** Multi-select chips end with their state: a check when on, a lock when it can't be turned off. */
function ChipState({ selected, fixed }: { selected: boolean; fixed: boolean }) {
  if (fixed) return <Lock className="-mr-0.5 size-3 opacity-60" aria-hidden="true" />;
  if (selected) return <Check className="-mr-0.5 size-3.5" strokeWidth={2.5} aria-hidden="true" />;
  return null;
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
    <div className="grid grid-cols-[minmax(0,1fr)] gap-2.5 px-5 py-5 animate-in fade-in duration-300 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-6 sm:px-7">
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
