"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import type { SessionUser } from "@/lib/session";

/** The signed-in screen: who you are, and a way out. Build your app from here. */
export function Account({
  user,
  onSignOut,
}: {
  user: SessionUser;
  onSignOut: () => Promise<void>;
}) {
  const [pending, setPending] = useState(false);
  // "Ada Lovelace" → AL; with no name, the email's first letter.
  const initials = user.name
    ? user.name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase())
        .join("")
    : (user.email?.[0]?.toUpperCase() ?? "");

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>You're signed in</CardTitle>
      </CardHeader>
      <CardContent className="flex items-center gap-4">
        {user.image ? (
          // A remote avatar from the auth provider; next/image would need each host allowed.
          // biome-ignore lint/performance/noImgElement: see above
          <img src={user.image} alt="" className="size-12 rounded-full object-cover" />
        ) : (
          <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-medium">
            {initials || "?"}
          </span>
        )}
        <div className="grid min-w-0">
          {user.name && <p className="truncate font-medium">{user.name}</p>}
          {user.email && <p className="truncate text-sm text-muted-foreground">{user.email}</p>}
        </div>
      </CardContent>
      <CardFooter className="mt-2">
        <Button
          variant="outline"
          className="w-full"
          disabled={pending}
          onClick={async () => {
            setPending(true);
            await onSignOut();
            setPending(false);
          }}
        >
          {pending ? "Signing out…" : "Sign out"}
        </Button>
      </CardFooter>
    </Card>
  );
}
