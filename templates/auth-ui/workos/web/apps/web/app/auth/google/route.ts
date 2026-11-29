import { getSignInUrl } from "@workos-inc/authkit-nextjs";
import { redirect } from "next/navigation";

/**
 * Starts Google sign-in. AuthKit's sign-in URL with the provider set to Google skips WorkOS's
 * hosted page and goes straight to Google; WorkOS then returns to /callback.
 */
export async function GET() {
  const url = new URL(await getSignInUrl());
  url.searchParams.set("provider", "GoogleOAuth");
  url.searchParams.delete("screen_hint");
  redirect(url.toString());
}
