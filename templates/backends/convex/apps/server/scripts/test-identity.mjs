/**
 * Who `pnpm api` calls functions as. Functions read the user id from the token's subject
 * (convex/lib/auth.ts), so a test user is just a made-up subject.
 */
export async function identityFor(name) {
  return { subject: `test_${name}`, name };
}
