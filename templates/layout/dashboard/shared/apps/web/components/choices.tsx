import type { LucideIcon } from "lucide-react";
import type { MouseEvent } from "react";

/** A few options side by side, one of them on. */
export function Choices({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value?: string;
  onChange: (id: string, event: MouseEvent<HTMLElement>) => void;
  options: { id: string; label: string; icon?: LucideIcon }[];
}) {
  return (
    <fieldset aria-label={label} className="flex w-fit flex-wrap gap-1 rounded-full bg-muted p-1">
      {options.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          aria-pressed={value === id}
          onClick={(event) => onChange(id, event)}
          className="flex h-10 cursor-pointer items-center gap-2 rounded-full px-4 text-[0.9375rem] font-medium text-muted-foreground transition duration-200 hover:text-foreground active:scale-95 aria-pressed:bg-brand aria-pressed:text-brand-foreground max-md:h-11"
        >
          {Icon && <Icon className="size-4" />}
          {label}
        </button>
      ))}
    </fieldset>
  );
}
