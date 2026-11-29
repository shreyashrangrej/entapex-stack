/** Settings for sending sign-in codes. Without Resend, codes are printed in the terminal. */
export interface EmailSettings {
  appName: string;
  /** From https://resend.com/api-keys. */
  resendApiKey?: string;
  /** A sender on a domain you verified in Resend, e.g. "My App <sign-in@example.com>". */
  from?: string;
  production: boolean;
}

/**
 * Sends a sign-in code. With RESEND_API_KEY and EMAIL_FROM set it goes by email through Resend.
 * Without them, in development, it's printed in the terminal running the server, so you can sign
 * in with no email service. In production a missing email service is an error, never a log line:
 * anyone who can read the logs could sign in as anyone.
 */
export async function sendSignInCode(settings: EmailSettings, to: string, code: string) {
  const { appName, resendApiKey, from, production } = settings;
  if (!resendApiKey || !from) {
    if (production)
      throw new Error("Set RESEND_API_KEY and EMAIL_FROM so the server can email sign-in codes.");
    console.log(
      [
        "",
        `  Sign-in code for ${to}: ${code}`,
        "  To get codes by email instead, add RESEND_API_KEY and EMAIL_FROM to apps/server/.env.",
        "",
      ].join("\n"),
    );
    return;
  }
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${resendApiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from,
      to,
      subject: `${code} is your ${appName} sign-in code`,
      text: `Your ${appName} sign-in code is ${code}. It expires in 10 minutes. If you didn't ask for it, you can ignore this email.`,
    }),
  });
  if (!response.ok)
    throw new Error(`Resend couldn't send the code (${response.status}): ${await response.text()}`);
}
