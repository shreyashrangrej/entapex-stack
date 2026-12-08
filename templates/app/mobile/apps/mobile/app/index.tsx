import { Stack } from "expo-router";
import { ActivityIndicator, KeyboardAvoidingView, ScrollView, View } from "react-native";
import { Account } from "@/components/account";
import { SignInForm } from "@/components/sign-in-form";
import { useSession } from "@/lib/session";
import { stack } from "@/lib/stack";

/** The whole app so far: sign in, then see your account. Build your product from here. */
export default function Home() {
  const { user, isPending, signOut } = useSession();

  return (
    <KeyboardAvoidingView className="flex-1 bg-background" behavior="padding">
      <Stack.Screen options={{ title: stack.name }} />
      <ScrollView
        contentContainerClassName="flex-grow justify-center gap-6 px-5 py-8"
        keyboardShouldPersistTaps="handled"
      >
        <View className="w-full max-w-md self-center">
          {isPending ? (
            <ActivityIndicator />
          ) : user ? (
            <Account user={user} onSignOut={signOut} />
          ) : (
            <SignInForm />
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
