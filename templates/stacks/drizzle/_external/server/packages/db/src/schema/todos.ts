import { boolean, index, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

/**
 * The sample feature: each signed-in user has their own todo list.
 * Users live in the auth provider (Clerk or WorkOS), so userId holds their id there.
 */
export const todo = pgTable(
  "todo",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id").notNull(),
    title: text("title").notNull(),
    done: boolean("done").default(false).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("todo_user_id_idx").on(table.userId)],
);

export type Todo = typeof todo.$inferSelect;
