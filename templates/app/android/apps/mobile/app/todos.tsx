import { Redirect, Stack, useRouter } from "expo-router";
import { Trash2 } from "lucide-react-native";
import { useState } from "react";
import { FlatList, View } from "react-native";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Icon } from "@/components/ui/icon";
import { Input } from "@/components/ui/input";
import { Text } from "@/components/ui/text";
import { useTodos } from "@/hooks/use-todos";
import { useSession } from "@/lib/session";

export default function TodosScreen() {
  const router = useRouter();
  const { user, isPending, signOut } = useSession();
  const todos = useTodos(Boolean(user));
  const [title, setTitle] = useState("");

  if (isPending) return null;
  if (!user) return <Redirect href="/sign-in" />;

  async function add() {
    if (!title.trim()) return;
    await todos.add(title);
    setTitle("");
  }

  async function onSignOut() {
    await signOut();
    router.replace("/");
  }

  return (
    <View className="flex-1 gap-4 bg-background p-6">
      <Stack.Screen options={{ title: "Todos" }} />
      <View className="flex-row items-center justify-between gap-4">
        <Text variant="muted" className="shrink">
          {user.email || user.name}
        </Text>
        <Button variant="outline" size="sm" onPress={onSignOut}>
          <Text>Sign out</Text>
        </Button>
      </View>
      <View className="flex-row gap-2">
        <Input
          className="flex-1"
          placeholder="What needs doing?"
          value={title}
          onChangeText={setTitle}
          onSubmitEditing={add}
          returnKeyType="done"
          maxLength={200}
        />
        <Button onPress={add} disabled={todos.isAdding}>
          <Text>Add</Text>
        </Button>
      </View>
      <FlatList
        data={todos.items ?? []}
        keyExtractor={(item) => item.id}
        refreshing={todos.isFetching}
        onRefresh={() => todos.refetch()}
        ListEmptyComponent={
          <Text variant="muted" className="py-6 text-center">
            {todos.isLoading ? "Loading…" : "Nothing yet. Add your first todo above."}
          </Text>
        }
        renderItem={({ item }) => (
          <View className="flex-row items-center gap-3 border-b border-border py-3">
            <Checkbox
              checked={item.done}
              onCheckedChange={(checked) => todos.setDone(item.id, checked)}
            />
            <Text className={`flex-1 ${item.done ? "text-muted-foreground line-through" : ""}`}>
              {item.title}
            </Text>
            <Button
              variant="ghost"
              size="icon"
              accessibilityLabel={`Delete ${item.title}`}
              onPress={() => todos.remove(item.id)}
            >
              <Icon as={Trash2} className="text-muted-foreground" />
            </Button>
          </View>
        )}
      />
    </View>
  );
}
