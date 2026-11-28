import { getSignInUrl } from "@workos-inc/authkit-nextjs";
import { redirect } from "next/navigation";

/** Opens WorkOS's hosted sign-in page. */
export async function GET() {
  redirect(await getSignInUrl());
}
