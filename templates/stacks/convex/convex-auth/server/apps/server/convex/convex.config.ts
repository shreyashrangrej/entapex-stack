import authPassword from "@convex-dev/auth/components/password/convex.config.js";
import authUsername from "@convex-dev/auth/components/username/convex.config.js";
import auth from "@convex-dev/auth/convex.config.js";
import { defineApp } from "convex/server";

const app = defineApp();
// Convex Auth: sessions, plus the username + password sign-in method.
app.use(auth);
app.use(authPassword);
app.use(authUsername);

export default app;
