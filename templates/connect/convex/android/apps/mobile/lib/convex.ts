import { ConvexReactClient } from "convex/react";
import { devUrl } from "./dev-url";

const url = process.env.EXPO_PUBLIC_CONVEX_URL;
export const convexConfigured = Boolean(url);

/**
 * The app's one Convex client. `pnpm dev` runs a local deployment at http://127.0.0.1:3210;
 * on a phone, localhost is rewritten to the computer running it.
 */
export const convex = new ConvexReactClient(url ? devUrl(url) : "https://missing.convex.cloud", {
  unsavedChangesWarning: false,
});
