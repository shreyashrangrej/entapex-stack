import "@/global.css";

import {
  SpaceGrotesk_600SemiBold,
  SpaceGrotesk_700Bold,
  useFonts,
} from "@expo-google-fonts/space-grotesk";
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
  const [fontsLoaded, fontError] = useFonts({ SpaceGrotesk_600SemiBold, SpaceGrotesk_700Bold });
  // Without the heading font the app still works, so a load error doesn't block it.
  if (!fontsLoaded && !fontError) return null;

  return (
    <ThemeProvider value={NAV_THEME[mode]}>
      <StatusBar style={mode === "dark" ? "light" : "dark"} />
      <AuthProvider>
        <Providers>
          <Stack
            screenOptions={{
              headerRight: () => <ThemeToggle />,
              headerShadowVisible: false,
              headerTitleStyle: { fontFamily: "SpaceGrotesk_700Bold", fontSize: 20 },
            }}
          />
        </Providers>
      </AuthProvider>
      <PortalHost />
    </ThemeProvider>
  );
}
