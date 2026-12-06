import { useState } from "react";
import { View } from "react-native";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Text } from "@/components/ui/text";
import { useSignIn } from "@/lib/session";

/**
 * Sign in with Google, or with a one-time code sent to an email address. New emails get an
 * account on first sign-in, so there is no separate sign-up. The provider-specific part is in
 * lib/session.tsx.
 */
export function SignInForm() {
  const signIn = useSignIn();
  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function run(action: () => Promise<string | null>) {
    setPending(true);
    setError(null);
    const problem = await action();
    setPending(false);
    if (problem) setError(problem);
    return !problem;
  }

  if (step === "code") {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Check your email</CardTitle>
          <CardDescription>Enter the code we sent to {email}.</CardDescription>
        </CardHeader>
        <CardContent className="gap-4">
          <View className="gap-2">
            <Label nativeID="code">Code</Label>
            <Input
              aria-labelledby="code"
              value={code}
              onChangeText={setCode}
              keyboardType="number-pad"
              autoComplete="one-time-code"
              textContentType="oneTimeCode"
              maxLength={8}
              autoFocus
            />
          </View>
          {signIn.codeHint ? <Text variant="muted">{signIn.codeHint}</Text> : null}
          {notice ? <Text variant="muted">{notice}</Text> : null}
          {error ? <Text className="text-destructive text-sm">{error}</Text> : null}
          <Button
            disabled={pending || code.trim().length === 0}
            onPress={() => run(() => signIn.verifyCode(email, code.replace(/\s/g, "")))}
          >
            <Text>{pending ? "Checking…" : "Continue"}</Text>
          </Button>
          <View className="flex-row justify-between">
            <Button
              variant="link"
              onPress={() => {
                setStep("email");
                setCode("");
                setError(null);
              }}
            >
              <Text>Use another email</Text>
            </Button>
            <Button
              variant="link"
              disabled={pending}
              onPress={async () => {
                if (await run(() => signIn.sendCode(email))) setNotice("We sent a new code.");
              }}
            >
              <Text>Send a new code</Text>
            </Button>
          </View>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Sign in</CardTitle>
        <CardDescription>New here? Signing in creates your account.</CardDescription>
      </CardHeader>
      <CardContent className="gap-4">
        <Button variant="outline" disabled={pending} onPress={() => run(() => signIn.google())}>
          <Text>Continue with Google</Text>
        </Button>
        <View className="flex-row items-center gap-3">
          <View className="h-px flex-1 bg-border" />
          <Text variant="muted">or</Text>
          <View className="h-px flex-1 bg-border" />
        </View>
        <View className="gap-2">
          <Label nativeID="email">Email</Label>
          <Input
            aria-labelledby="email"
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
          />
        </View>
        {error ? <Text className="text-destructive text-sm">{error}</Text> : null}
        <Button
          disabled={pending || email.trim().length === 0}
          onPress={async () => {
            const value = email.trim();
            if (await run(() => signIn.sendCode(value))) {
              setEmail(value);
              setNotice(null);
              setStep("code");
            }
          }}
        >
          <Text>{pending ? "Sending…" : "Continue with email"}</Text>
        </Button>
      </CardContent>
    </Card>
  );
}
