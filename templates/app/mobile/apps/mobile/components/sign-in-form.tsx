import { ArrowRightIcon, KeyRoundIcon, MailIcon } from "lucide-react-native";
import { type ReactNode, useState } from "react";
import { View } from "react-native";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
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
      <View className="gap-7">
        <Heading title="Check your email">
          Enter the code we sent to <Text className="font-medium">{email}</Text>.
        </Heading>
        <View className="gap-2">
          <Label nativeID="code">Code</Label>
          <View className="justify-center">
            <View className={ICON}>
              <Icon as={KeyRoundIcon} className="size-4.5 text-faint" />
            </View>
            <Input
              aria-labelledby="code"
              value={code}
              onChangeText={setCode}
              keyboardType="number-pad"
              autoComplete="one-time-code"
              textContentType="oneTimeCode"
              maxLength={8}
              className={`${FIELD} font-mono tracking-[4px]`}
              autoFocus
            />
          </View>
        </View>
        {signIn.codeHint ? <Text variant="muted">{signIn.codeHint}</Text> : null}
        {notice ? <Text variant="muted">{notice}</Text> : null}
        {error ? <Text className="text-destructive text-sm">{error}</Text> : null}
        <Button
          className={PRIMARY}
          disabled={pending || code.trim().length === 0}
          onPress={() => run(() => signIn.verifyCode(email, code.replace(/\s/g, "")))}
        >
          <Text className="text-[15px] font-semibold">{pending ? "Checking…" : "Continue"}</Text>
          <Icon as={ArrowRightIcon} className="size-4 text-primary-foreground" />
        </Button>
        <View className="flex-row justify-between">
          <Button
            variant="link"
            className="px-0"
            onPress={() => {
              setStep("email");
              setCode("");
              setError(null);
            }}
          >
            <Text className="text-brand">Use another email</Text>
          </Button>
          <Button
            variant="link"
            className="px-0"
            disabled={pending}
            onPress={async () => {
              if (await run(() => signIn.sendCode(email))) setNotice("We sent a new code.");
            }}
          >
            <Text className="text-brand">Send a new code</Text>
          </Button>
        </View>
      </View>
    );
  }

  return (
    <View className="gap-7">
      <Heading title="Welcome back">Sign in to your account to continue.</Heading>
      <Button
        variant="outline"
        className="h-12 rounded-xl bg-card"
        disabled={pending}
        onPress={() => run(() => signIn.google())}
      >
        <Text className="text-[15px]">Continue with Google</Text>
      </Button>
      <View className="flex-row items-center gap-3.5">
        <View className="h-px flex-1 bg-border" />
        <Text className="text-xs font-medium tracking-widest text-muted-foreground uppercase">
          or
        </Text>
        <View className="h-px flex-1 bg-border" />
      </View>
      <View className="gap-2">
        <Label nativeID="email">Email</Label>
        <View className="justify-center">
          <View className={ICON}>
            <Icon as={MailIcon} className="size-4.5 text-faint" />
          </View>
          <Input
            aria-labelledby="email"
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            className={FIELD}
          />
        </View>
      </View>
      {error ? <Text className="text-destructive text-sm">{error}</Text> : null}
      <Button
        className={PRIMARY}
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
        <Text className="text-[15px] font-semibold">
          {pending ? "Sending…" : "Continue with email"}
        </Text>
        <Icon as={ArrowRightIcon} className="size-4 text-primary-foreground" />
      </Button>
      <Text variant="muted">New here? Signing in creates your account.</Text>
    </View>
  );
}

// Icon only sizes and colours itself, so a View places it inside the field.
const ICON = "pointer-events-none absolute left-4 z-10";
const FIELD = "h-12 rounded-xl bg-card pl-11 text-[15px] dark:bg-background";
const PRIMARY = "h-12 flex-row gap-2 rounded-xl";

function Heading({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="gap-2.5">
      <Text
        role="heading"
        aria-level={1}
        className="font-heading text-[32px] leading-[38px] text-foreground"
      >
        {title}
      </Text>
      <Text className="text-[15px] leading-6 text-muted-foreground">{children}</Text>
    </View>
  );
}
