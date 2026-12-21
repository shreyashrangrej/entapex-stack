import type { ReactNode } from "react";

/** One setting: what it is at the left, the setting itself at the right. */
export function Setting({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className="grid max-w-6xl gap-x-12 gap-y-4 lg:grid-cols-[18rem_minmax(0,1fr)]">
      <div className="flex flex-col gap-1">
        <h2 className="font-heading text-lg leading-tight font-semibold tracking-[-0.02em]">
          {title}
        </h2>
        <p className="max-w-[40ch] text-sm text-pretty text-muted-foreground">{description}</p>
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}
