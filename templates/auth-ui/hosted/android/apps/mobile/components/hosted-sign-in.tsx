import { Stack, useRouter } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Text } from "@/components/ui/text";
import { useHostedSignIn } from "@/lib/session";

/** Sign-in happens on the provider's own page, in the browser, and comes back to the app. */
export function HostedSignIn({ mode }: { mode: "sign-in" | "sign-up" }) {
  const router = useRouter();
  const start = useHostedSignIn();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const signUp = mode === "sign-up";

  async function onPress() {
    setPending(true);
    setError(null);
    try {
      if (await start(mode)) router.replace("/todos");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Sign-in failed. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <View className="flex-1 justify-center bg-background p-6">
      <Stack.Screen options={{ title: signUp ? "Create an account" : "Sign in" }} />
      <Card>
        <CardHeader>
          <CardTitle>{signUp ? "Create an account" : "Sign in"}</CardTitle>
          <CardDescription>
            A secure page opens in your browser, then brings you back.
          </CardDescription>
        </CardHeader>
        <CardContent className="gap-4">
          {error && <Text className="text-destructive text-sm">{error}</Text>}
          <Button onPress={onPress} disabled={pending}>
            <Text>{pending ? "Waiting for the browser…" : "Continue"}</Text>
          </Button>
        </CardContent>
      </Card>
    </View>
  );
}
