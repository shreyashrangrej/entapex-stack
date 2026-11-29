import { httpRouter } from "convex/server";
import { auth } from "./auth";

const http = httpRouter();

// Convex Auth's routes: OAuth callbacks (Google) and the keys that verify its tokens.
auth.addHttpRoutes(http);

export default http;
