import { randomBytes } from "node:crypto";
import type { StackConfig } from "@entapex/stack-config";

/**
 * Every setting a project reads from .env files, per app. The CLI writes two files per app:
 * `.env.example` (committed, documents everything) and `.env` (gitignored, ready to run, with
 * generated secrets filled in and the values only the user can get left blank).
 */
export interface EnvVar {
  name: string;
  /** What it is, shown as a comment. */
  about: string;
  /** Written into .env. Leave out for values the user must get from a dashboard. */
  value?: string;
  /** Where the user gets the value. Set for every value the user must fill in. */
  from?: string;
  /** Shown in .env.example instead of the value. */
  example?: string;
  /** Commented out in .env (optional overrides). */
  optional?: boolean;
  /** A random secret made for this project: kept out of .env.example. */
  generated?: boolean;
}

export interface EnvFile {
  /** Folder of the app, e.g. "apps/web". */
  dir: string;
  vars: EnvVar[];
}

const secret = (bytes = 32) => randomBytes(bytes).toString("base64url");

/** Local Supabase (`supabase start`) always uses this URL and this public demo key. */
export const LOCAL_SUPABASE_URL = "http://127.0.0.1:54321";
export const LOCAL_SUPABASE_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0";

const CLERK_KEYS = "Clerk dashboard → Configure → API keys";
const GOOGLE_KEYS =
  "Google Cloud console → APIs & Services → Credentials → Create OAuth client ID (Web application)";

/**
 * Optional settings for sign-in when the server sends its own codes (Better Auth, Convex Auth):
 * Google keys turn on "Continue with Google", and Resend sends codes by email. Without Resend,
 * codes are printed in the terminal while developing.
 */
function signInVars(googleRedirect: string, where: string): EnvVar[] {
  return [
    {
      name: "GOOGLE_CLIENT_ID",
      about: `Turns on "Continue with Google". Add ${googleRedirect} as an authorized redirect URI`,
      from: GOOGLE_KEYS,
      example: "1234567890-abc.apps.googleusercontent.com",
      optional: true,
    },
    {
      name: "GOOGLE_CLIENT_SECRET",
      about: "The secret of the same Google OAuth client",
      from: GOOGLE_KEYS,
      example: "GOCSPX-...",
      optional: true,
    },
    {
      name: "RESEND_API_KEY",
      about: `Sends sign-in codes by email. Unset, codes are printed in the terminal running pnpm dev${where}`,
      from: "https://resend.com/api-keys",
      example: "re_...",
      optional: true,
    },
    {
      name: "EMAIL_FROM",
      about: "Who sign-in emails come from, on a domain you verified in Resend",
      example: "My App <sign-in@example.com>",
      optional: true,
    },
  ];
}
const WORKOS_KEYS = "WorkOS dashboard → API keys";

/** WorkOS Magic Auth needs the secret API key, so the phone app's email codes go through the backend. */
function workosApiKey(where: string): EnvVar {
  return {
    name: "WORKOS_API_KEY",
    about: `Sends email sign-in codes (WorkOS Magic Auth)${where}`,
    from: WORKOS_KEYS,
    example: "sk_test_...",
  };
}

export function envFiles(config: StackConfig): EnvFile[] {
  const web = config.platforms.includes("web");
  const android = config.platforms.includes("android");
  const { backend, auth } = config;
  const files: EnvFile[] = [];

  // ---- apps/server
  const server: EnvVar[] = [];
  if (backend === "drizzle") {
    server.push(
      {
        name: "WEB_URL",
        about: "The web app's URL, allowed to call the API",
        value: "http://localhost:3000",
      },
      {
        name: "DATABASE_URL",
        about: `Postgres connection string from ${config.dbHost === "supabase" ? "Supabase (Connect → ORMs → Drizzle)" : "Neon (Connection string)"}. Unset, the server uses a local PGlite database in apps/server/.data/pglite`,
        example: "postgres://user:password@host/db?sslmode=require",
        optional: true,
      },
    );
    if (auth === "better-auth") {
      server.push(
        {
          name: "BETTER_AUTH_SECRET",
          about: "32+ random characters that sign sessions",
          value: secret(),
          generated: true,
        },
        {
          name: "BETTER_AUTH_URL",
          about: "Public URL of this API server",
          value: "http://localhost:4000",
        },
        ...signInVars("http://localhost:4000/api/auth/callback/google", ""),
      );
    }
    if (auth === "clerk")
      server.push({
        name: "CLERK_SECRET_KEY",
        about: "Checks Clerk session tokens",
        from: CLERK_KEYS,
        example: "sk_test_...",
      });
    if (auth === "workos") {
      server.push({
        name: "WORKOS_CLIENT_ID",
        about: "Checks WorkOS access tokens",
        from: WORKOS_KEYS,
        example: "client_...",
      });
      if (android) server.push(workosApiKey(" for the phone app"));
    }
  }
  if (backend === "supabase") {
    if (auth === "clerk")
      server.push({
        name: "CLERK_DOMAIN",
        about: "Lets Supabase trust Clerk sign-ins (supabase/config.toml)",
        from: "Clerk dashboard → Integrations → Supabase → Frontend API URL, without https://",
        example: "verb-noun-00.clerk.accounts.dev",
      });
    if (auth === "workos")
      server.push({
        name: "WORKOS_ISSUER_URL",
        about: "Lets Supabase trust WorkOS sign-ins (supabase/config.toml)",
        from: `${WORKOS_KEYS}: https://api.workos.com/user_management/<your client id>`,
        example: "https://api.workos.com/user_management/client_...",
      });
    if (auth === "workos" && android)
      server.push(
        {
          name: "WORKOS_CLIENT_ID",
          about: "Your WorkOS application, for the phone app's email codes (supabase/functions)",
          from: WORKOS_KEYS,
          example: "client_...",
        },
        workosApiKey(" for the phone app (supabase/functions)"),
      );
  }
  if (backend === "convex") {
    if (auth === "clerk")
      server.push({
        name: "CLERK_JWT_ISSUER_DOMAIN",
        about: "Lets Convex trust Clerk sign-ins. `pnpm dev` copies it into Convex",
        from: "Clerk dashboard → Integrations → Convex → Frontend API URL",
        example: "https://verb-noun-00.clerk.accounts.dev",
      });
    if (auth === "workos") {
      server.push({
        name: "WORKOS_CLIENT_ID",
        about: "Lets Convex trust WorkOS sign-ins. `pnpm dev` copies it into Convex",
        from: WORKOS_KEYS,
        example: "client_...",
      });
      if (android)
        server.push(workosApiKey(" for the phone app. `pnpm dev` copies it into Convex"));
    }
    if (auth === "better-auth")
      server.push(
        {
          name: "SITE_URL",
          about: "The web app's URL, allowed to sign in",
          value: "http://localhost:3000",
        },
        ...signInVars(
          "http://localhost:3000/api/auth/callback/google",
          ". `pnpm dev` copies these into Convex",
        ),
      );
    if (auth === "convex-auth")
      server.push(
        {
          name: "SITE_URL",
          about: "The web app's URL: where Google sends people back to after signing in",
          value: "http://localhost:3000",
        },
        ...signInVars(
          "http://127.0.0.1:3211/api/auth/callback/google",
          ". `pnpm dev` copies these into Convex",
        ),
      );
  }
  if (server.length) files.push({ dir: "apps/server", vars: server });

  // ---- apps/web
  if (web) {
    const vars: EnvVar[] = [];
    if (backend === "drizzle")
      vars.push({
        name: "API_URL",
        about:
          "Where the API server runs; /api is forwarded there. Set it to the server's public URL in production",
        value: "http://localhost:4000",
      });
    if (backend === "supabase")
      vars.push(
        {
          name: "NEXT_PUBLIC_SUPABASE_URL",
          about: "Your Supabase project URL. This is the local one from `supabase start`",
          value: LOCAL_SUPABASE_URL,
        },
        {
          name: "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
          about: "Supabase publishable (anon) key. This is the local one",
          value: LOCAL_SUPABASE_KEY,
        },
      );
    if (backend === "convex") {
      vars.push({
        name: "NEXT_PUBLIC_CONVEX_URL",
        about: "Your Convex deployment. This is the local one `pnpm dev` starts",
        value: "http://127.0.0.1:3210",
      });
      if (auth === "better-auth")
        vars.push({
          name: "NEXT_PUBLIC_CONVEX_SITE_URL",
          about: "Your Convex deployment's HTTP actions URL (auth runs there)",
          value: "http://127.0.0.1:3211",
        });
    }
    if (auth === "clerk")
      vars.push(
        {
          name: "NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY",
          about: "Clerk publishable key. Sign-in shows setup steps until it is set",
          from: CLERK_KEYS,
          example: "pk_test_...",
        },
        {
          name: "CLERK_SECRET_KEY",
          about: "Clerk secret key",
          from: CLERK_KEYS,
          example: "sk_test_...",
        },
      );
    if (auth === "workos")
      vars.push(
        {
          name: "WORKOS_CLIENT_ID",
          about: "Your WorkOS application",
          from: WORKOS_KEYS,
          example: "client_...",
        },
        workosApiKey(""),
        {
          name: "WORKOS_COOKIE_PASSWORD",
          about: "32+ random characters that encrypt the session cookie",
          value: secret(24),
          generated: true,
        },
        {
          name: "NEXT_PUBLIC_WORKOS_REDIRECT_URI",
          about: "Add this URL under Redirects in the WorkOS dashboard",
          value: "http://localhost:3000/callback",
        },
      );
    if (vars.length) files.push({ dir: "apps/web", vars });
  }

  // ---- apps/mobile
  if (android) {
    const vars: EnvVar[] = [];
    if (backend === "drizzle")
      vars.push({
        name: "EXPO_PUBLIC_API_URL",
        about: "The API server's public URL. Unset, the app uses the computer running `pnpm dev`",
        example: "https://api.example.com",
        optional: true,
      });
    if (backend === "supabase")
      vars.push(
        {
          name: "EXPO_PUBLIC_SUPABASE_URL",
          about: "Your Supabase project URL. localhost is rewritten to your computer's address",
          value: LOCAL_SUPABASE_URL,
        },
        {
          name: "EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
          about: "Supabase publishable (anon) key. This is the local one",
          value: LOCAL_SUPABASE_KEY,
        },
      );
    if (backend === "convex") {
      vars.push({
        name: "EXPO_PUBLIC_CONVEX_URL",
        about: "Your Convex deployment. localhost is rewritten to your computer's address",
        value: "http://127.0.0.1:3210",
      });
      if (auth === "better-auth")
        vars.push({
          name: "EXPO_PUBLIC_CONVEX_SITE_URL",
          about: "Your Convex deployment's HTTP actions URL (auth runs there)",
          value: "http://127.0.0.1:3211",
        });
    }
    if (auth === "clerk")
      vars.push({
        name: "EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY",
        about: "Clerk publishable key",
        from: CLERK_KEYS,
        example: "pk_test_...",
      });
    if (auth === "workos")
      vars.push({
        name: "EXPO_PUBLIC_WORKOS_CLIENT_ID",
        about: "Your WorkOS application",
        from: WORKOS_KEYS,
        example: "client_...",
      });
    if (vars.length) files.push({ dir: "apps/mobile", vars });
  }

  return files;
}

function comment(text: string): string {
  return text
    .split("\n")
    .map((line) => `# ${line}`)
    .join("\n");
}

export function exampleFile(file: EnvFile): string {
  const body = file.vars
    .map((v) => {
      const notes = [
        `${v.about}.`,
        v.from && `Get it from: ${v.from}`,
        v.generated && "Any random string works: openssl rand -base64 32",
      ].filter(Boolean);
      const value = v.generated ? "" : (v.example ?? v.value ?? "");
      return `${comment(notes.join("\n"))}\n${v.optional ? "# " : ""}${v.name}=${value}`;
    })
    .join("\n\n");
  return `# Settings for ${file.dir}. Copy to .env (pnpm create entapex-stack already wrote one).\n\n${body}\n`;
}

export function localFile(file: EnvFile): string {
  const body = file.vars
    .map((v) => {
      const where = v.from ? `\nGet it from: ${v.from}` : "";
      const line = v.optional ? `# ${v.name}=` : `${v.name}=${v.value ?? ""}`;
      return `${comment(`${v.about}.${where}`)}\n${line}`;
    })
    .join("\n\n");
  return `# Written by create-entapex-stack. Not committed (see .gitignore).\n\n${body}\n`;
}

/** Values the user still has to paste in, for the README's setup steps. */
export function missingValues(config: StackConfig): { file: string; name: string; from: string }[] {
  return envFiles(config).flatMap((file) =>
    file.vars
      .filter((v) => v.from && !v.optional)
      .map((v) => ({ file: `${file.dir}/.env`, name: v.name, from: v.from as string })),
  );
}
