import { Link, Stack } from "expo-router";
import { ScrollView, View } from "react-native";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Text } from "@/components/ui/text";
import { useSession } from "@/lib/session";
import { stack } from "@/lib/stack";

export default function Home() {
  const { user, isPending } = useSession();

  return (
    <>
      <Stack.Screen options={{ title: stack.name }} />
      <ScrollView className="bg-background" contentContainerClassName="gap-6 p-6">
        <View className="gap-2">
          <Text variant="muted">Created with entapex-stack</Text>
          <Text variant="h1" className="text-left">
            {stack.name}
          </Text>
          <Text variant="muted">
            Sign in to try the sample feature: a todo list shared with the web app.
          </Text>
        </View>

        {!isPending && (
          <View className="gap-3">
            {user ? (
              <Link href="/todos" asChild>
                <Button>
                  <Text>Open your todos</Text>
                </Button>
              </Link>
            ) : (
              <>
                <Link href="/sign-up" asChild>
                  <Button>
                    <Text>Create an account</Text>
                  </Button>
                </Link>
                <Link href="/sign-in" asChild>
                  <Button variant="outline">
                    <Text>Sign in</Text>
                  </Button>
                </Link>
              </>
            )}
          </View>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Your stack</CardTitle>
            <CardDescription>Saved in entapex.json at the project root.</CardDescription>
          </CardHeader>
          <CardContent className="gap-2">
            {stack.summary.map(([label, value]) => (
              <View key={label} className="flex-row justify-between gap-4">
                <Text variant="muted">{label}</Text>
                <Text className="shrink text-right">{value}</Text>
              </View>
            ))}
          </CardContent>
        </Card>
      </ScrollView>
    </>
  );
}
