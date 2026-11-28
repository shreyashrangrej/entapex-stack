import { httpRouter } from "convex/server";
import { authComponent, createAuth } from "./auth";

const http = httpRouter();
// Better Auth's routes (/api/auth/*), served by this deployment's HTTP actions URL.
authComponent.registerRoutes(http, createAuth);

export default http;
