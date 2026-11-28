/** Who is calling the API. `id` is what data is stored under (each table's userId column). */
export interface AuthUser {
  id: string;
  email?: string;
  name?: string;
}

/** What the server needs from an auth provider. Each provider in src/index.ts implements it. */
export interface ServerAuth {
  /** Requests the provider answers itself (Better Auth's /api/auth/*). Absent for hosted providers. */
  handler?: (request: Request) => Promise<Response>;
  /** The signed-in user for a request, or null. */
  authenticate: (headers: Headers) => Promise<AuthUser | null>;
}

/** Reads `Authorization: Bearer <token>`. */
export function bearerToken(headers: Headers): string | null {
  const value = headers.get("authorization");
  return value?.toLowerCase().startsWith("bearer ") ? value.slice(7).trim() || null : null;
}
