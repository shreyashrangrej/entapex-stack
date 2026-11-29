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

describe("account", () => {
  it("tells signed-in users who they are", async () => {
    const { as } = testConvex();
    expect(await as("alice").query(api.account.me, {})).toMatchObject({ id: "alice" });
  });

  it("refuses signed-out callers", async () => {
    const { as } = testConvex();
    await expect(as(null).query(api.account.me, {})).rejects.toThrow("Sign in first.");
  });
});
