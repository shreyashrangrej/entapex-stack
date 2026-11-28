"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { useTodos } from "@/hooks/use-todos";
import { useSession } from "@/lib/session";

export default function TodosPage() {
  const router = useRouter();
  const { user, isPending, signOut } = useSession();
  const todos = useTodos(Boolean(user));
  const [title, setTitle] = useState("");

  useEffect(() => {
    // A full page load, because with hosted sign-in /sign-in redirects to another site.
    if (!isPending && !user) window.location.replace("/sign-in");
  }, [isPending, user]);

  async function onAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim()) return;
    await todos.add(title);
    setTitle("");
  }

  async function onSignOut() {
    await signOut();
    router.push("/");
  }

  if (!user) return null;
  const open = todos.items?.filter((t) => !t.done).length ?? 0;

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-6 py-16">
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm text-muted-foreground">Signed in as {user.email || user.name}</p>
        <Button variant="outline" size="sm" onClick={onSignOut}>
          Sign out
        </Button>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Todos</CardTitle>
          <CardDescription>
            {todos.isLoading ? "Loading…" : `${open} open. Also on the Android app.`}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <form onSubmit={onAdd} className="flex gap-2">
            <Input
              aria-label="New todo"
              placeholder="What needs doing?"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={200}
            />
            <Button type="submit" disabled={todos.isAdding}>
              Add
            </Button>
          </form>
          <ul className="flex flex-col divide-y">
            {todos.items?.map((item) => (
              <li key={item.id} className="flex items-center gap-3 py-2">
                <Checkbox
                  id={`todo-${item.id}`}
                  checked={item.done}
                  onCheckedChange={(checked) => todos.setDone(item.id, checked)}
                />
                <label
                  htmlFor={`todo-${item.id}`}
                  className={`flex-1 text-sm ${item.done ? "text-muted-foreground line-through" : ""}`}
                >
                  {item.title}
                </label>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Delete ${item.title}`}
                  onClick={() => todos.remove(item.id)}
                >
                  <Trash2 />
                </Button>
              </li>
            ))}
            {todos.items?.length === 0 && (
              <li className="py-6 text-center text-sm text-muted-foreground">
                Nothing yet. Add your first todo above.
              </li>
            )}
          </ul>
        </CardContent>
      </Card>
    </main>
  );
}
