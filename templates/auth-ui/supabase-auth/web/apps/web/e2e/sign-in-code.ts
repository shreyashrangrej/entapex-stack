/**
 * The sign-in code for an email in tests: read from the inbox of local Supabase (Mailpit, at
 * http://127.0.0.1:54324), where every email it sends lands.
 */
export async function signInCode(email: string): Promise<string> {
  const inbox = "http://127.0.0.1:54324/api/v1";
  for (let attempt = 0; attempt < 30; attempt++) {
    const search = await fetch(`${inbox}/search?query=${encodeURIComponent(`to:"${email}"`)}`);
    const { messages = [] } = (await search.json()) as { messages?: { ID: string }[] };
    const latest = messages[0];
    if (latest) {
      const message = await fetch(`${inbox}/message/${latest.ID}`);
      const { Text = "", HTML = "" } = (await message.json()) as { Text?: string; HTML?: string };
      const code = /\b(\d{6})\b/.exec(`${Text} ${HTML.replace(/<[^>]+>/g, " ")}`)?.[1];
      if (code) return code;
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`No sign-in email for ${email} in the local Supabase inbox.`);
}
