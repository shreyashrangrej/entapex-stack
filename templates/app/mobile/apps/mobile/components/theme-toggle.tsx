import { MoonIcon, SunIcon } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { Uniwind, useUniwind } from "uniwind";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";

/** A light/dark switch. Until tapped, the app follows the device's setting. */
export function ThemeToggle() {
  // shortcut: the choice resets when the app restarts; save it (for example with AsyncStorage) to keep it.
  const { theme } = useUniwind();
  const dark = theme === "dark";

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel="Dark mode"
      accessibilityState={{ checked: dark }}
      hitSlop={6}
      onPress={() => Uniwind.setTheme(dark ? "light" : "dark")}
      className="web:mr-2 h-8 w-15 justify-center rounded-full border border-border bg-secondary"
    >
      <View className="absolute left-2">
        <Icon as={SunIcon} className="size-3.5 text-faint" />
      </View>
      <View className="absolute right-2">
        <Icon as={MoonIcon} className="size-3.5 text-faint" />
      </View>
      <View
        className={cn(
          "absolute top-0.5 size-6.5 items-center justify-center rounded-full",
          dark ? "left-7.5 bg-brand" : "left-0.5 bg-white shadow-sm",
        )}
      >
        <Icon
          as={dark ? MoonIcon : SunIcon}
          className={cn("size-3.5", dark ? "text-brand-foreground" : "text-amber-700")}
        />
      </View>
    </Pressable>
  );
}
