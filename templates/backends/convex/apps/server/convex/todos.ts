import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireUserId } from "./lib/auth";

/** The sample feature: each signed-in user has their own todo list. */

export const list = query({
  args: {},
  handler: async (ctx) => {
    const userId = await requireUserId(ctx);
    return ctx.db
      .query("todos")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .collect();
  },
});

export const create = mutation({
  args: { title: v.string() },
  handler: async (ctx, { title }) => {
    const userId = await requireUserId(ctx);
    const trimmed = title.trim();
    if (trimmed.length < 1 || trimmed.length > 200)
      throw new Error("A title needs 1 to 200 characters.");
    return ctx.db.insert("todos", { userId, title: trimmed, done: false });
  },
});

export const setDone = mutation({
  args: { id: v.id("todos"), done: v.boolean() },
  handler: async (ctx, { id, done }) => {
    const userId = await requireUserId(ctx);
    const todo = await ctx.db.get(id);
    if (!todo || todo.userId !== userId) throw new Error("Todo not found.");
    await ctx.db.patch(id, { done });
  },
});

export const remove = mutation({
  args: { id: v.id("todos") },
  handler: async (ctx, { id }) => {
    const userId = await requireUserId(ctx);
    const todo = await ctx.db.get(id);
    if (!todo || todo.userId !== userId) throw new Error("Todo not found.");
    await ctx.db.delete(id);
  },
});
