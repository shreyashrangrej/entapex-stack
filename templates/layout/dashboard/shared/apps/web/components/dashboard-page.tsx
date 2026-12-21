import type { ReactNode } from "react";

/** A dashboard page: its title on the frame, and its content on the sheet below. */
export function DashboardPage({
  title,
  description,
  actions,
  children,
}: {
  title: string;
  description?: ReactNode;
  /** Buttons beside the title. */
  actions?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <main className="flex min-w-0 flex-1 flex-col">
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4 px-5 pt-3 pb-6 sm:px-9 md:pt-7">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="font-heading text-[1.75rem] leading-9 font-semibold tracking-[-0.03em]">
            {title}
          </h1>
          {description && <p className="text-[0.9375rem] text-muted-foreground">{description}</p>}
        </div>
        {actions}
      </header>
      <div className="sheet flex flex-1 flex-col gap-14 rounded-t-[1.75rem] bg-background px-5 py-8 sm:px-9 md:rounded-tr-none">
        {children}
      </div>
    </main>
  );
}
