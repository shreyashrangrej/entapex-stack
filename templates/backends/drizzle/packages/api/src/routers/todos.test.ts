import { describe, expect, it } from "vitest";
import { testApi } from "../testing";

describe("todos", () => {
  it("creates, lists, ticks and removes a user's todos", async () => {
    const api = await testApi();
    const alice = await api.as("alice");

    const todo = await alice.todos.create({ title: "  Buy milk  " });
    if (!todo) throw new Error("create returned nothing");
    expect(todo.title).toBe("Buy milk");
    expect(await alice.todos.list()).toMatchObject([{ id: todo.id, done: false }]);

    await alice.todos.setDone({ id: todo.id, done: true });
    expect(await alice.todos.list()).toMatchObject([{ id: todo.id, done: true }]);

    await alice.todos.remove({ id: todo.id });
    expect(await alice.todos.list()).toEqual([]);
  });

  it("keeps each user's todos private", async () => {
    const api = await testApi();
    const alice = await api.as("alice");
    const bob = await api.as("bob");
    const todo = await alice.todos.create({ title: "Alice's" });
    if (!todo) throw new Error("create returned nothing");

    expect(await bob.todos.list()).toEqual([]);
    await bob.todos.setDone({ id: todo.id, done: true });
    await bob.todos.remove({ id: todo.id });
    expect(await alice.todos.list()).toMatchObject([{ id: todo.id, done: false }]);
  });

  it("refuses signed-out callers and empty titles", async () => {
    const api = await testApi();
    const nobody = await api.as(null);
    await expect(nobody.todos.list()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    const alice = await api.as("alice");
    await expect(alice.todos.create({ title: "   " })).rejects.toMatchObject({
      code: "BAD_REQUEST",
    });
  });
});
