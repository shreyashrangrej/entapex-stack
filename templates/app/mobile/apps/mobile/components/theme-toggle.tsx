import { MoonIcon, SunIcon } from "lucide-react-native";
import { Uniwind, useUniwind } from "uniwind";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";

/** Switches between light and dark. Until tapped, the app follows the device's setting. */
export function ThemeToggle() {
  // shortcut: the choice resets when the app restarts; save it (for example with AsyncStorage) to keep it.
  const { theme } = useUniwind();
  const dark = theme === "dark";

  return (
    <Button
      variant="ghost"
      size="icon"
      className="web:mr-2"
      accessibilityLabel="Toggle theme"
      onPress={() => Uniwind.setTheme(dark ? "light" : "dark")}
    >
      <Icon as={dark ? SunIcon : MoonIcon} />
    </Button>
  );
}
