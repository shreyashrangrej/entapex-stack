export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 22 22" aria-hidden="true" className={className}>
      <path d="M11 2 20.5 19.5h-19z" className="fill-brand" />
      <path d="M11 10.5 15.2 18H6.8z" className="fill-background" />
    </svg>
  );
}
