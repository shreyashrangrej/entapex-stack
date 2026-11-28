/**
 * The hero's terminal: what a first session looks like, taken from a real run of the
 * entapex workflow (a habit tracker, spec to verified in four commands).
 */
const LINES: { kind: "cmd" | "prompt" | "ok" | "dim"; text: string }[] = [
  { kind: "cmd", text: "pnpm create entapex-stack@latest habits --yes" },
  { kind: "ok", text: "Created a web + Android Turborepo · plugins installed" },
  { kind: "cmd", text: "cd habits && claude" },
  { kind: "prompt", text: "/entapex:spec a habit tracker with daily streaks" },
  { kind: "ok", text: "spec.md · 9 acceptance criteria · 2 tables" },
  { kind: "prompt", text: "/entapex:plan habit-tracker" },
  { kind: "ok", text: "plan.md · 8 tasks, starting from pnpm gen" },
  { kind: "prompt", text: "/entapex:build habit-tracker" },
  { kind: "dim", text: "backend · web-ui · qa subagents · 8 commits" },
  { kind: "ok", text: "8/8 tasks · pnpm check passes" },
  { kind: "prompt", text: "/entapex:verify habit-tracker" },
  { kind: "ok", text: "9/9 criteria checked in a real browser" },
];

export function HeroTerminal() {
  return (
    <figure className="overflow-hidden rounded-2xl bg-zinc-950 shadow-2xl shadow-zinc-950/20 ring-1 ring-zinc-900 dark:shadow-none dark:ring-white/10">
      <div className="flex items-center justify-between px-5 pt-4 pb-1">
        <div className="flex gap-1.5">
          <span className="size-2.5 rounded-full bg-zinc-800" />
          <span className="size-2.5 rounded-full bg-zinc-800" />
          <span className="size-2.5 rounded-full bg-zinc-800" />
        </div>
        <span className="font-mono text-[11px] text-zinc-500">~/habits</span>
      </div>
      <pre className="overflow-x-auto px-5 py-4 font-mono text-[12.5px] leading-6 sm:text-[13px] xl:text-sm xl:leading-7">
        {LINES.map((line) => (
          <div key={line.text} className="whitespace-pre">
            {line.kind === "cmd" && (
              <>
                <span className="select-none text-zinc-600">{"$ "}</span>
                <span className="text-zinc-100">{line.text}</span>
              </>
            )}
            {line.kind === "prompt" && (
              <>
                <span className="select-none text-violet-400">{"› "}</span>
                <span className="text-zinc-100">{line.text}</span>
              </>
            )}
            {line.kind === "ok" && (
              <>
                <span className="select-none text-emerald-400">{"  ✓ "}</span>
                <span className="text-zinc-400">{line.text}</span>
              </>
            )}
            {line.kind === "dim" && <span className="text-zinc-600">{`    ${line.text}`}</span>}
          </div>
        ))}
      </pre>
      <figcaption className="flex flex-wrap items-center gap-x-3 gap-y-1 bg-zinc-900/60 px-5 py-3 font-mono text-[11px] text-zinc-500">
        <span className="text-violet-400">entapex</span>
        <span>habit-tracker 8/8</span>
        <span className="text-emerald-400">check ✓</span>
        <span>feature/habit-tracker</span>
      </figcaption>
    </figure>
  );
}
