import { useState } from "react";
import { Image, View } from "react-native";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Text } from "@/components/ui/text";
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
    <Card>
      <CardHeader>
        <CardTitle>You're signed in</CardTitle>
      </CardHeader>
      <CardContent className="gap-6">
        <View className="flex-row items-center gap-4">
          {user.image ? (
            <Image source={{ uri: user.image }} className="size-12 rounded-full" />
          ) : (
            <View className="size-12 items-center justify-center rounded-full bg-muted">
              <Text className="font-medium">{initials || "?"}</Text>
            </View>
          )}
          <View className="shrink">
            {user.name ? <Text className="font-medium">{user.name}</Text> : null}
            {user.email ? <Text variant="muted">{user.email}</Text> : null}
          </View>
        </View>
        <Button
          variant="outline"
          disabled={pending}
          onPress={async () => {
            setPending(true);
            await onSignOut();
            setPending(false);
          }}
        >
          <Text>{pending ? "Signing out…" : "Sign out"}</Text>
        </Button>
      </CardContent>
    </Card>
  );
}
