"use server";

import { getWorkOS, saveSession } from "@workos-inc/authkit-nextjs";
import { headers } from "next/headers";

// Email codes with WorkOS Magic Auth. These run on the server because they need WORKOS_API_KEY.
// WorkOS emails the code itself; while developing it is also printed in the terminal.

const SETUP =
  "Email sign-in isn't set up yet. Add WORKOS_API_KEY to apps/web/.env (WorkOS dashboard → API keys), then restart pnpm dev.";

export async function sendCode(email: string): Promise<string | null> {
  if (!process.env.WORKOS_API_KEY) return SETUP;
  try {
    const { code } = await getWorkOS().userManagement.createMagicAuth({ email });
    if (process.env.NODE_ENV !== "production") printCode(email, code);
    return null;
  } catch (error) {
    return problem(error, "send");
  }
}

export async function verifyCode(email: string, code: string): Promise<string | null> {
  if (!process.env.WORKOS_API_KEY) return SETUP;
  try {
    const auth = await getWorkOS().userManagement.authenticateWithMagicAuth({
      clientId: process.env.WORKOS_CLIENT_ID ?? "",
      email,
      code,
    });
    const origin =
      (await headers()).get("origin") ?? process.env.NEXT_PUBLIC_WORKOS_REDIRECT_URI ?? "";
    await saveSession(auth, origin);
    return null;
  } catch (error) {
    return problem(error, "verify");
  }
}

function problem(error: unknown, step: "send" | "verify"): string {
  const message = error instanceof Error ? error.message : String(error);
  console.error("WorkOS sign-in failed:", message);
  if (/api key|unauthorized/i.test(message))
    return "WorkOS rejected WORKOS_API_KEY. Check it in apps/web/.env (WorkOS dashboard → API keys).";
  if (/invalid.?client/i.test(message))
    return "WorkOS doesn't know WORKOS_CLIENT_ID. Check it in apps/web/.env (WorkOS dashboard → API keys).";
  if (/magic.?auth.*(disabled|not enabled)/i.test(message))
    return "Turn on Magic Auth in the WorkOS dashboard (Authentication → Magic Auth), then try again.";
  if (step === "verify") return "That code didn't work. Check it, or send a new one.";
  return "We couldn't send a code to that address. Check it and try again.";
}

function printCode(email: string, code: string) {
  console.log(
    [
      "",
      "┌─ Sign-in code ──────────────────────────────",
      `│ ${email}: ${code}`,
      "│ WorkOS also emails it to that address.",
      "└─────────────────────────────────────────────",
      "",
    ].join("\n"),
  );
}
