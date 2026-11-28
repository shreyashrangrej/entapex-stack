import { getSignUpUrl } from "@workos-inc/authkit-nextjs";
import { redirect } from "next/navigation";

/** Opens WorkOS's hosted sign-up page. */
export async function GET() {
  redirect(await getSignUpUrl());
}
