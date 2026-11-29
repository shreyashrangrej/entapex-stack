import { protectedProcedure, router } from "../trpc";

/** The signed-in user, as the server sees them. A small example of a protected procedure. */
export const accountRouter = router({
  me: protectedProcedure.query(({ ctx }) => ({
    id: ctx.user.id,
    email: ctx.user.email || null,
    name: ctx.user.name || null,
  })),
});
