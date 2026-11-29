import { accountRouter } from "./routers/account";
import { publicProcedure, router } from "./trpc";

export const appRouter = router({
  health: publicProcedure.query(() => ({ ok: true })),
  account: accountRouter,
  // entapex:routers (pnpm gen adds new routers above this line; keep it)
});

/** Import this type (not the router) in the apps to get end-to-end types. */
export type AppRouter = typeof appRouter;

export { type Context, createContext } from "./trpc";
