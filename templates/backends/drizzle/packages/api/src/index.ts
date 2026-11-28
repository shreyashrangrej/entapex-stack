import { todosRouter } from "./routers/todos";
import { publicProcedure, router } from "./trpc";

export const appRouter = router({
  health: publicProcedure.query(() => ({ ok: true })),
  todos: todosRouter,
  // entapex:routers (pnpm gen adds new routers above this line; keep it)
});

/** Import this type (not the router) in the apps to get end-to-end types. */
export type AppRouter = typeof appRouter;

export { type Context, createContext } from "./trpc";
