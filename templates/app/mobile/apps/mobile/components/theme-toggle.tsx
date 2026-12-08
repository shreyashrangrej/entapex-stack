import { MoonIcon, SunIcon } from "lucide-react-native";
import { Pressable, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, withTiming } from "react-native-reanimated";
import { Uniwind, useUniwind } from "uniwind";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";

/** A light/dark switch. Until tapped, the app follows the device's setting. */
export function ThemeToggle() {
  // shortcut: the choice resets when the app restarts; save it (for example with AsyncStorage) to keep it.
  const { theme } = useUniwind();
  const dark = theme === "dark";
  // The knob slides like the web switch: 0.28s, fast start, soft landing.
  const slide = useAnimatedStyle(
    () => ({
      transform: [
        {
          translateX: withTiming(dark ? 28 : 0, {
            duration: 280,
            easing: Easing.bezier(0.2, 0.8, 0.2, 1),
          }),
        },
      ],
    }),
    [dark],
  );

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel="Dark mode"
      accessibilityHint={dark ? "Switch to light mode" : "Switch to dark mode"}
      accessibilityState={{ checked: dark }}
      hitSlop={6}
      onPress={() => Uniwind.setTheme(dark ? "light" : "dark")}
      className="web:mr-2 h-8 w-15 justify-center rounded-full border border-border bg-[#ededf1] dark:bg-secondary"
    >
      <View className="absolute left-2">
        <Icon as={SunIcon} className="size-3.5 text-faint" />
      </View>
      <View className="absolute right-2">
        <Icon as={MoonIcon} className="size-3.5 text-faint" />
      </View>
      <Animated.View
        style={slide}
        className={cn(
          "absolute top-0.5 left-0.5 size-6.5 items-center justify-center rounded-full",
          dark ? "bg-brand" : "bg-white shadow-sm",
        )}
      >
        <Icon
          as={dark ? MoonIcon : SunIcon}
          className={cn("size-3.5", dark ? "text-brand-foreground" : "text-amber-700")}
          strokeWidth={2.2}
        />
      </Animated.View>
    </Pressable>
  );
}
