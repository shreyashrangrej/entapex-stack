import { describe, expect, it } from "vitest";
import { allSetups, DEFAULT_CONFIG, normalizeConfig, resolveConfig } from "./config";
import { fromFlagRecord, fromSearchParams, toCommand, toSearchParams } from "./flags";
import {
  choiceState,
  getQuestion,
  isQuestionVisible,
  selectChoice,
  stackSummary,
  visibleChoices,
} from "./questions";

const errors = (input: Parameters<typeof resolveConfig>[0]) =>
  resolveConfig(input).problems.filter((p) => p.level === "error");

describe("defaults", () => {
  it("an empty input gives the default config with no problems", () => {
    const { config, problems } = resolveConfig({});
    expect(config).toEqual(DEFAULT_CONFIG);
    expect(problems).toEqual([]);
  });
});

describe("platforms", () => {
  it("keeps only the platforms picked, in a fixed order", () => {
    expect(normalizeConfig({ platforms: "android,web" }).platforms).toEqual(["web", "android"]);
    expect(normalizeConfig({ platforms: ["android"] }).platforms).toEqual(["android"]);
  });

  it("rejects coming-soon platforms", () => {
    expect(errors({ platforms: "web,desktop" })[0]?.message).toBe("Desktop is coming soon.");
  });

  it("accepts iOS, alone or with the others", () => {
    expect(normalizeConfig({ platforms: "ios,web,android" }).platforms).toEqual([
      "web",
      "android",
      "ios",
    ]);
    expect(normalizeConfig({ platforms: "ios" }).plugins).not.toContain("android");
  });

  it("drops the web plugin when there is no web app", () => {
    expect(normalizeConfig({ platforms: "android" }).plugins).not.toContain("web");
  });
});

describe("layout", () => {
  it("is blank unless the dashboard is picked", () => {
    expect(normalizeConfig({}).layout).toBe("blank");
    expect(normalizeConfig({ layout: "dashboard", backend: "none" }).layout).toBe("dashboard");
    expect(errors({ layout: "admin" })[0]?.message).toBe(
      'Unknown layout "admin". Use: blank, dashboard.',
    );
  });

  it("only applies to the web app", () => {
    const { config, problems } = resolveConfig({ platforms: "android", layout: "dashboard" });
    expect(config.layout).toBeNull();
    expect(problems[0]?.level).toBe("warning");
    expect(isQuestionVisible("layout", config)).toBe(false);
    expect(toCommand(config)).not.toContain("--layout");
    // Adding the web app back brings the default layout.
    expect(selectChoice(config, "platforms", "web").config.layout).toBe("blank");
  });
});

describe("backend, Postgres host and auth", () => {
  it("asks for a Postgres host only with Drizzle", () => {
    expect(normalizeConfig({ backend: "drizzle" }).dbHost).toBe("neon");
    expect(normalizeConfig({ backend: "convex" }).dbHost).toBeNull();
    expect(resolveConfig({ backend: "convex", dbHost: "neon" }).problems[0]?.level).toBe("warning");
  });

  it("defaults auth to the backend's own provider", () => {
    expect(normalizeConfig({ backend: "drizzle" }).auth).toBe("better-auth");
    expect(normalizeConfig({ backend: "supabase" }).auth).toBe("supabase-auth");
    expect(normalizeConfig({ backend: "convex" }).auth).toBe("convex-auth");
  });

  it("has no auth without a backend, and ignores an auth flag with a warning", () => {
    const config = normalizeConfig({ backend: "none" });
    expect(config.auth).toBeNull();
    expect(config.dbHost).toBeNull();
    expect(isQuestionVisible("auth", config)).toBe(false);
    expect(stackSummary(config)).toContainEqual(["Auth", "No sign-in"]);
    const { problems } = resolveConfig({ backend: "none", auth: "clerk" });
    expect(problems).toEqual([
      { field: "auth", level: "warning", message: "Sign-in needs a backend. Ignored." },
    ]);
    expect(toCommand(config)).toContain("--backend none");
    expect(toCommand(config)).not.toContain("--auth");
  });

  it("refuses Better Auth with the Supabase backend and points to Drizzle", () => {
    expect(errors({ backend: "supabase", auth: "better-auth" })[0]?.message).toContain(
      "--backend drizzle --db-host supabase",
    );
    expect(errors({ backend: "convex", auth: "better-auth" })).toEqual([]);
  });

  it("allows Clerk and WorkOS with every backend", () => {
    for (const backend of ["drizzle", "supabase", "convex"]) {
      expect(errors({ backend, auth: "clerk" })).toEqual([]);
      expect(errors({ backend, auth: "workos" })).toEqual([]);
    }
  });

  it("refuses Supabase Auth and Convex Auth without their backend", () => {
    expect(errors({ backend: "drizzle", auth: "supabase-auth" })[0]?.message).toBe(
      "Supabase Auth needs the Supabase backend.",
    );
    expect(errors({ backend: "supabase", auth: "convex-auth" })[0]?.message).toBe(
      "Convex Auth needs the Convex backend.",
    );
  });
});

describe("hosting", () => {
  it("skips hosting when there is nothing to host", () => {
    expect(normalizeConfig({ platforms: "android", backend: "convex" }).hosting).toBeNull();
    expect(normalizeConfig({ platforms: "android", backend: "drizzle" }).hosting).toBe("vercel");
  });

  it("keeps the picked host", () => {
    expect(normalizeConfig({ hosting: "docker" }).hosting).toBe("docker");
    expect(normalizeConfig({ hosting: "cloudflare-workers" }).hosting).toBe("cloudflare-workers");
    expect(errors({ hosting: "heroku" })[0]?.message).toMatch(/Unknown hosting provider/);
  });
});

describe("plugins and autonomy", () => {
  it("adds the plugins autopilot needs", () => {
    expect(normalizeConfig({ plugins: "autopilot" }).plugins).toEqual([
      "git",
      "test",
      "release",
      "autopilot",
    ]);
  });

  it("asks for autonomy only with autopilot", () => {
    expect(normalizeConfig({ plugins: "git" }).autonomy).toBeNull();
    expect(normalizeConfig({ plugins: "autopilot", autonomy: "full" }).autonomy).toBe("full");
  });

  it("accepts none", () => {
    expect(normalizeConfig({ plugins: "none" }).plugins).toEqual([]);
  });
});

describe("project name", () => {
  it("suggests a valid name", () => {
    const { config, problems } = resolveConfig({ name: "My Cool App" });
    expect(config.name).toBe("my-cool-app");
    expect(problems[0]?.message).toBe(
      '"My Cool App" is not a valid project name. Try "my-cool-app".',
    );
  });
});

describe("selectChoice", () => {
  it("moves auth to the new backend's default when the user never changed it", () => {
    const { config } = selectChoice(DEFAULT_CONFIG, "backend", "supabase");
    expect(config.auth).toBe("supabase-auth");
    expect(config.dbHost).toBeNull();
  });

  it("drops auth for no backend and brings the default back with one", () => {
    const none = selectChoice(DEFAULT_CONFIG, "backend", "none").config;
    expect(none.auth).toBeNull();
    expect(selectChoice(none, "backend", "convex").config.auth).toBe("convex-auth");
  });

  it("keeps a portable auth provider the user picked", () => {
    const withClerk = selectChoice(DEFAULT_CONFIG, "auth", "clerk").config;
    expect(selectChoice(withClerk, "backend", "convex").config.auth).toBe("clerk");
  });

  it("won't remove the last platform or agent", () => {
    const androidOnly = selectChoice(DEFAULT_CONFIG, "platforms", "web").config;
    expect(selectChoice(androidOnly, "platforms", "android").blocked).toBe(
      "Keep at least one platform.",
    );
    expect(selectChoice(DEFAULT_CONFIG, "agents", "claude-code").blocked).toBe(
      "Keep at least one coding agent.",
    );
  });

  it("turns a platform's plugin back on when the platform is added again", () => {
    const androidOnly = selectChoice(DEFAULT_CONFIG, "platforms", "web").config;
    expect(androidOnly.plugins).not.toContain("web");
    expect(selectChoice(androidOnly, "platforms", "web").config.plugins).toContain("web");
  });

  it("protects the plugins autopilot needs", () => {
    expect(selectChoice(DEFAULT_CONFIG, "plugins", "git").blocked).toMatch(/needed by autopilot/);
    const noAutopilot = selectChoice(DEFAULT_CONFIG, "plugins", "autopilot").config;
    expect(noAutopilot.autonomy).toBeNull();
    expect(selectChoice(noAutopilot, "plugins", "git").config.plugins).not.toContain("git");
  });

  it("blocks coming-soon choices", () => {
    expect(selectChoice(DEFAULT_CONFIG, "platforms", "desktop").blocked).toBe(
      "Desktop is coming soon.",
    );
  });
});

describe("question visibility", () => {
  it("shows native auth only with its backend", () => {
    const ids = (backend: string) =>
      visibleChoices("auth", normalizeConfig({ backend })).map((c) => c.id);
    expect(ids("drizzle")).toEqual(["better-auth", "clerk", "workos"]);
    expect(ids("supabase")).toEqual(["clerk", "workos", "supabase-auth"]);
    expect(ids("supabase")).not.toContain("convex-auth");
    expect(ids("convex")).toContain("convex-auth");
  });

  it("hides questions that don't apply", () => {
    const convexAndroid = normalizeConfig({
      backend: "convex",
      platforms: "android",
      plugins: "git",
    });
    expect(isQuestionVisible("dbHost", convexAndroid)).toBe(false);
    expect(isQuestionVisible("hosting", convexAndroid)).toBe(false);
    expect(isQuestionVisible("autonomy", convexAndroid)).toBe(false);
  });

  it("marks the backend's default auth", () => {
    const c = normalizeConfig({ backend: "convex" });
    const convexAuth = getQuestion("auth").choices.find((x) => x.id === "convex-auth");
    if (!convexAuth) throw new Error("missing choice");
    expect(choiceState(c, "auth", convexAuth).isDefault).toBe(true);
  });
});

describe("flags and URLs", () => {
  it("prints a full command", () => {
    expect(toCommand(DEFAULT_CONFIG)).toBe(
      "pnpm dlx entapex-stack@latest my-app --platforms web,android --layout blank --backend drizzle --db-host neon --auth better-auth --agents claude-code --hosting vercel --plugins web,android,git,test,release,autopilot,ponytail --autonomy gated --yes",
    );
  });

  it("prints a short command with only non-default flags", () => {
    expect(toCommand(DEFAULT_CONFIG, { minimal: true })).toBe(
      "pnpm dlx entapex-stack@latest my-app --yes",
    );
    const convex = normalizeConfig({
      name: "notes",
      backend: "convex",
      agents: "claude-code,codex",
    });
    expect(toCommand(convex, { minimal: true })).toBe(
      "pnpm dlx entapex-stack@latest notes --backend convex --agents claude-code,codex --yes",
    );
  });

  it("round-trips every config through flags and URLs", () => {
    const samples = [
      DEFAULT_CONFIG,
      normalizeConfig({ platforms: "android", backend: "convex", plugins: "none" }),
      normalizeConfig({ backend: "supabase", auth: "workos", agents: "cursor,gemini" }),
      normalizeConfig({ layout: "dashboard", backend: "none" }),
      normalizeConfig({
        name: "shop",
        dbHost: "supabase",
        plugins: "autopilot,ponytail",
        autonomy: "full",
      }),
    ];
    for (const config of samples) {
      const record: Record<string, string> = { name: config.name };
      const args = toCommand(config).split(" ").slice(4, -1);
      for (let i = 0; i < args.length; i += 2) record[(args[i] ?? "").slice(2)] = args[i + 1] ?? "";
      expect(fromFlagRecord(record).config).toEqual(config);
      expect(fromSearchParams(toSearchParams(config))).toEqual(config);
    }
  });
});

describe("stackSummary", () => {
  it("describes the default stack", () => {
    expect(stackSummary(DEFAULT_CONFIG)).toEqual([
      ["Platforms", "Web, Android"],
      ["Web layout", "Blank"],
      ["Backend", "Drizzle + Postgres on Neon"],
      ["Auth", "Better Auth"],
      ["Coding agents", "Claude Code"],
      ["Hosting", "Vercel"],
      [
        "Plugins",
        "entapex, Project skills, entapex-web, entapex-android, entapex-git, entapex-test, entapex-release, entapex-autopilot, ponytail",
      ],
      ["Autonomy", "Autopilot with gates"],
    ]);
  });

  it("describes an Android-only Convex stack", () => {
    const rows = Object.fromEntries(
      stackSummary(normalizeConfig({ platforms: "android", backend: "convex", plugins: "none" })),
    );
    expect(rows.Backend).toBe("Convex");
    expect(rows.Auth).toBe("Convex Auth");
    expect(rows.Hosting).toBe("Nothing to host");
    expect(rows.Autonomy).toBe("Autopilot not installed");
  });
});

describe("allSetups", () => {
  it("lists every platform, backend, host and auth combination once", () => {
    const setups = allSetups();
    // 4 platform sets × (Drizzle: 2 hosts × 3 auth + Supabase: 3 + Convex: 4 + no backend: 1)
    expect(setups).toHaveLength(56);
    expect(new Set(setups.map((s) => s.name)).size).toBe(56);
    for (const setup of setups) expect(resolveConfig(setup).problems).toEqual([]);
  });
});
