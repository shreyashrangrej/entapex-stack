import { describe, expect, it } from "vitest";
import { testApi } from "../testing";

describe("account", () => {
  it("tells signed-in users who they are", async () => {
    const api = await testApi();
    const me = await (await api.as("alice")).account.me();
    expect(me.id).toBe("alice");
  });

  it("turns away signed-out callers", async () => {
    const api = await testApi();
    await expect((await api.as(null)).account.me()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });
});
