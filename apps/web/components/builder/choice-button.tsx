import type { Choice, ChoiceState } from "@entapex/stack-config";
import { Check } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface ChoiceButtonProps {
  choice: Choice;
  state: ChoiceState;
  multi: boolean;
  onPick: () => void;
}

export function ChoiceButton({ choice, state, multi, onPick }: ChoiceButtonProps) {
  return (
    <button
      type="button"
      aria-pressed={state.selected}
      aria-disabled={state.disabled || undefined}
      onClick={onPick}
      className={cn(
        "flex min-w-0 items-start gap-3 rounded-lg border bg-background p-3 text-left transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        state.selected && !choice.locked && "border-brand bg-brand-soft",
        !state.selected && !choice.soon && "hover:border-foreground/30",
        choice.soon && "cursor-not-allowed border-dashed text-muted-foreground",
        (choice.locked || state.disabled) && "cursor-default",
        choice.locked && "bg-muted",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "mt-0.5 flex size-4 shrink-0 items-center justify-center border",
          multi ? "rounded-[4px]" : "rounded-full",
          state.selected
            ? choice.locked || state.disabled
              ? "border-muted-foreground bg-muted-foreground text-background"
              : "border-brand bg-brand text-brand-foreground"
            : "border-muted-foreground/50",
        )}
      >
        {state.selected && <Check className="size-3" strokeWidth={3} />}
      </span>
      <span className="grid min-w-0 gap-0.5">
        <span className="flex flex-wrap items-center gap-1.5 text-sm font-medium">
          {choice.label}
          {state.isDefault && (
            <Badge variant="outline" className="h-4 px-1.5 text-[10px] uppercase tracking-wide">
              Default
            </Badge>
          )}
          {state.note && (
            <Badge variant="secondary" className="h-4 px-1.5 text-[10px] uppercase tracking-wide">
              {state.note}
            </Badge>
          )}
        </span>
        <span className="text-xs text-muted-foreground">{choice.description}</span>
      </span>
    </button>
  );
}
