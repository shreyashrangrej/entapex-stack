import { describe, expect, it, vi } from "vitest";
import { api } from "../convex/_generated/api";
import { testConvex } from "./setup";

// The signed-in user is the token's subject (the auth provider itself is tested by its makers).
vi.mock("../convex/lib/auth", () => ({
  requireUserId: async (ctx: {
    auth: { getUserIdentity: () => Promise<{ subject: string } | null> };
  }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Sign in first.");
    return identity.subject;
  },
}));

describe("todos", () => {
  it("creates, lists, ticks and removes a user's todos", async () => {
    const { as } = testConvex();
    const alice = as("alice");
    const id = await alice.mutation(api.todos.create, { title: "  Buy milk  " });
    expect(await alice.query(api.todos.list, {})).toMatchObject([
      { _id: id, title: "Buy milk", done: false },
    ]);

    await alice.mutation(api.todos.setDone, { id, done: true });
    expect(await alice.query(api.todos.list, {})).toMatchObject([{ _id: id, done: true }]);

    await alice.mutation(api.todos.remove, { id });
    expect(await alice.query(api.todos.list, {})).toEqual([]);
  });

  it("keeps each user's todos private", async () => {
    const { as } = testConvex();
    const id = await as("alice").mutation(api.todos.create, { title: "Alice's" });
    expect(await as("bob").query(api.todos.list, {})).toEqual([]);
    await expect(as("bob").mutation(api.todos.remove, { id })).rejects.toThrow("not found");
    expect(await as("alice").query(api.todos.list, {})).toHaveLength(1);
  });

  it("refuses signed-out callers and empty titles", async () => {
    const { as } = testConvex();
    await expect(as(null).query(api.todos.list, {})).rejects.toThrow("Sign in first.");
    await expect(as("alice").mutation(api.todos.create, { title: "  " })).rejects.toThrow();
  });
});
