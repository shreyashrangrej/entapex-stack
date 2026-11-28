import { convexRun } from "./convex-run.mjs";

const PASSWORD = "test-password-1";

/**
 * Who `pnpm api` calls functions as. Convex Auth checks that the session behind a token exists,
 * so each test user is signed up for real (username "test-<name>") and calls run in that session.
 */
export async function identityFor(name) {
  const credentials = { username: `test-${name}`, password: PASSWORD };
  let result = convexRun("auth:signUpWithUsernamePassword", credentials);
  if (result.ok && result.value?.userError?.error === "USERNAME_TAKEN")
    result = convexRun("auth:signInWithUsernamePassword", credentials);
  const token = result.ok ? result.value?.tokens?.accessToken : null;
  if (!token)
    throw new Error(
      `Couldn't sign in test-${name}: ${result.error ?? JSON.stringify(result.value)}`,
    );
  const payload = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf8"));
  // The access token's subject is the session id; getAuthUserId looks the user up from it.
  return {
    subject: payload.sub,
    issuer: payload.iss,
    tokenIdentifier: `${payload.iss}|${payload.sub}`,
  };
}
