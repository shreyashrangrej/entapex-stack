import { Stack } from "expo-router";
import { ScrollView, View } from "react-native";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Text } from "@/components/ui/text";
import { stack } from "@/lib/stack";

export default function Home() {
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
            Your Android app is running. Edit apps/mobile/app/index.tsx and save to see changes.
          </Text>
        </View>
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
