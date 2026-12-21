import type { SessionUser } from "@/lib/session";
import { cn } from "@/lib/utils";

/** The user's picture, or their initials. Set the size with className. */
export function UserAvatar({ user, className }: { user: SessionUser; className: string }) {
  // "Ada Lovelace" → AL; with no name, the email's first letter.
  const initials = user.name
    ? user.name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase())
        .join("")
    : (user.email?.[0]?.toUpperCase() ?? "");

  return user.image ? (
    // A remote avatar from the auth provider; next/image would need each host allowed.
    // biome-ignore lint/performance/noImgElement: see above
    <img src={user.image} alt="" className={cn("shrink-0 rounded-full object-cover", className)} />
  ) : (
    <span
      aria-hidden="true"
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-brand font-heading font-semibold text-brand-foreground",
        className,
      )}
    >
      {initials || "?"}
    </span>
  );
}
