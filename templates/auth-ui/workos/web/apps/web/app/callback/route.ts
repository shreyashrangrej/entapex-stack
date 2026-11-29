import { handleAuth } from "@workos-inc/authkit-nextjs";

/** WorkOS sends people here after Google sign-in (NEXT_PUBLIC_WORKOS_REDIRECT_URI). */
export const GET = handleAuth({ returnPathname: "/" });
