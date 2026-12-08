import { KeyRoundIcon, LogOutIcon, type LucideIcon, MailIcon } from "lucide-react-native";
import { useState } from "react";
import { Image, View } from "react-native";
import { Tiles } from "@/components/tiles";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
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
  const firstName = user.name?.split(/\s+/)[0];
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
    <View className="gap-8">
      <View className="items-start gap-3">
        <View className="flex-row items-center gap-2 rounded-full bg-success-soft px-3 py-1.5">
          <View className="size-2 rounded-full bg-success" />
          <Text className="text-[13px] font-semibold text-success-foreground">Signed in</Text>
        </View>
        <Text
          role="heading"
          aria-level={1}
          className="font-heading text-[32px] leading-[38px] text-foreground"
        >
          {firstName ? `Welcome back, ${firstName}` : "Welcome back"}
        </Text>
        <Text className="text-muted-foreground">Here's the account you're signed in with.</Text>
      </View>

      <View className="overflow-hidden rounded-[20px] border border-border bg-card">
        <View className="h-30 overflow-hidden border-b border-panel-border bg-panel">
          <Tiles
            tiles={BANNER}
            columns={8}
            size={44}
            gap={8}
            radius={10}
            className="absolute top-3 right-4"
          />
        </View>
        <View className="-mt-12 gap-4 px-6 pb-6">
          {user.image ? (
            <Image
              source={{ uri: user.image }}
              className="size-24 rounded-full border-4 border-card"
            />
          ) : (
            <View className="size-24 items-center justify-center rounded-full border-4 border-card bg-brand">
              <Text className="font-heading text-[32px] text-brand-foreground">
                {initials || "?"}
              </Text>
            </View>
          )}
          <View className="gap-1">
            {user.name ? (
              <Text className="font-heading text-2xl text-foreground">{user.name}</Text>
            ) : null}
            {user.email ? (
              <Text className="text-[15px] text-muted-foreground">{user.email}</Text>
            ) : null}
          </View>
          <Button
            variant="outline"
            className="h-11 flex-row gap-2 self-start rounded-xl bg-card px-4"
            disabled={pending}
            onPress={async () => {
              setPending(true);
              await onSignOut();
              setPending(false);
            }}
          >
            <Icon as={LogOutIcon} className="size-4" />
            <Text>{pending ? "Signing out…" : "Sign out"}</Text>
          </Button>
        </View>
      </View>

      <View className="gap-3.5">
        <Text className="font-semibold">Account details</Text>
        <Detail icon={KeyRoundIcon} label="User ID" value={user.id} mono />
        {user.email ? <Detail icon={MailIcon} label="Email" value={user.email} /> : null}
      </View>
    </View>
  );
}

// 8 × 2 tiles, read row by row.
// biome-ignore format: keep the grid shape
const BANNER = [
  "line", "line hatch", "soft", "line", "accent plus up", "line", "line bars", "ink",
  "soft plus", "line", "line tri", "ink down", "line", "soft", "line", "line hatch",
];

function Detail({
  icon,
  label,
  value,
  mono,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <View className="gap-2 rounded-2xl border border-border bg-card px-5 py-4">
      <View className="flex-row items-center gap-2">
        <Icon as={icon} className="size-3.5 text-muted-foreground" />
        <Text className="text-[13px] font-medium text-muted-foreground">{label}</Text>
      </View>
      {/* Long-press to copy. */}
      <Text selectable className={mono ? "font-mono text-sm" : "text-[15px] font-medium"}>
        {value}
      </Text>
    </View>
  );
}
