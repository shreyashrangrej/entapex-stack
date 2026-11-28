import betterAuth from "@convex-dev/better-auth/convex.config";
import { defineApp } from "convex/server";

const app = defineApp();
// Better Auth keeps users and sessions in its own component inside this deployment.
app.use(betterAuth);

export default app;
