import { authkitProxy } from "@workos-inc/authkit-nextjs";
import { type NextFetchEvent, type NextRequest, NextResponse } from "next/server";

const authkit = authkitProxy();

/** Keeps the WorkOS session fresh on every page. Does nothing until WORKOS_CLIENT_ID is set. */
export default function proxy(request: NextRequest, event: NextFetchEvent) {
  if (!process.env.WORKOS_CLIENT_ID) return NextResponse.next();
  return authkit(request, event);
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
