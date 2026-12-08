import "@/global.css";

import { PortalHost } from "@rn-primitives/portal";
import { Stack } from "expo-router";
import { ThemeProvider } from "expo-router/react-navigation";
import { StatusBar } from "expo-status-bar";
import { useUniwind } from "uniwind";
import { Providers } from "@/components/providers";
import { ThemeToggle } from "@/components/theme-toggle";
import { AuthProvider } from "@/lib/auth-provider";
import { NAV_THEME } from "@/lib/theme";

export { ErrorBoundary } from "expo-router";

export default function RootLayout() {
  const { theme } = useUniwind();
  const mode = theme === "dark" ? "dark" : "light";

  return (
    <ThemeProvider value={NAV_THEME[mode]}>
      <StatusBar style={mode === "dark" ? "light" : "dark"} />
      <AuthProvider>
        <Providers>
          <Stack screenOptions={{ headerRight: () => <ThemeToggle /> }} />
        </Providers>
      </AuthProvider>
      <PortalHost />
    </ThemeProvider>
  );
}
