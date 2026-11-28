import { Link, Stack, useRouter } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, View } from "react-native";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Text } from "@/components/ui/text";
import { usePasswordAuth } from "@/lib/session";

export function AuthForm({ mode }: { mode: "sign-in" | "sign-up" }) {
  const router = useRouter();
  const auth = usePasswordAuth();
  const signUp = mode === "sign-up";
  const byEmail = auth.identifier === "email";
  const [name, setName] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit() {
    setPending(true);
    setError(null);
    const problem = signUp
      ? await auth.signUp({ identifier: identifier.trim(), password, name })
      : await auth.signIn({ identifier: identifier.trim(), password });
    setPending(false);
    if (problem) {
      setError(problem);
      return;
    }
    router.replace("/todos");
  }

  return (
    <KeyboardAvoidingView
      className="flex-1 justify-center bg-background p-6"
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <Stack.Screen options={{ title: signUp ? "Create an account" : "Sign in" }} />
      <Card>
        <CardHeader>
          <CardTitle>{signUp ? "Create an account" : "Sign in"}</CardTitle>
          <CardDescription>
            {signUp && byEmail ? "Use any email; nothing is sent to it." : "Welcome back."}
          </CardDescription>
        </CardHeader>
        <CardContent className="gap-4">
          {signUp && byEmail && (
            <View className="gap-2">
              <Label nativeID="name">Name</Label>
              <Input aria-labelledby="name" value={name} onChangeText={setName} />
            </View>
          )}
          <View className="gap-2">
            <Label nativeID="identifier">{byEmail ? "Email" : "Username"}</Label>
            <Input
              aria-labelledby="identifier"
              value={identifier}
              onChangeText={setIdentifier}
              autoCapitalize="none"
              autoComplete={byEmail ? "email" : "username"}
              keyboardType={byEmail ? "email-address" : "default"}
            />
          </View>
          <View className="gap-2">
            <Label nativeID="password">Password</Label>
            <Input
              aria-labelledby="password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoComplete={signUp ? "new-password" : "current-password"}
            />
          </View>
          {error && <Text className="text-destructive text-sm">{error}</Text>}
          <Button onPress={submit} disabled={pending}>
            <Text>{pending ? "Please wait…" : signUp ? "Create account" : "Sign in"}</Text>
          </Button>
          <Link href={signUp ? "/sign-in" : "/sign-up"} replace asChild>
            <Button variant="link">
              <Text>
                {signUp ? "Already have an account? Sign in" : "New here? Create an account"}
              </Text>
            </Button>
          </Link>
        </CardContent>
      </Card>
    </KeyboardAvoidingView>
  );
}
