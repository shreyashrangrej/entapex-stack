import { Stack } from "expo-router";
import { ActivityIndicator, KeyboardAvoidingView, ScrollView } from "react-native";
import { Account } from "@/components/account";
import { SignInForm } from "@/components/sign-in-form";
import { Text } from "@/components/ui/text";
import { useSession } from "@/lib/session";
import { stack } from "@/lib/stack";

/** The whole app so far: sign in, then see your account. Build your product from here. */
export default function Home() {
  const { user, isPending, signOut } = useSession();

  return (
    <KeyboardAvoidingView className="flex-1 bg-background" behavior="padding">
      <Stack.Screen options={{ title: stack.name }} />
      <ScrollView
        contentContainerClassName="flex-grow justify-center gap-6 p-6"
        keyboardShouldPersistTaps="handled"
      >
        <Text variant="h3" className="text-center">
          {stack.name}
        </Text>
        {isPending ? (
          <ActivityIndicator />
        ) : user ? (
          <Account user={user} onSignOut={signOut} />
        ) : (
          <SignInForm />
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
