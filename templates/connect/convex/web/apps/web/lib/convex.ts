import { ConvexReactClient } from "convex/react";

const url = process.env.NEXT_PUBLIC_CONVEX_URL;
export const convexConfigured = Boolean(url);

/** The app's one Convex client. `pnpm dev` runs a local deployment at http://127.0.0.1:3210. */
export const convex = new ConvexReactClient(url ?? "https://missing.convex.cloud");
