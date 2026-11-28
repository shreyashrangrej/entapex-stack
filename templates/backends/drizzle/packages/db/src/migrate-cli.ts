// `pnpm db:migrate`: applies the SQL files in ./drizzle to the database in DATABASE_URL.
import { connect } from "./client";

const connection = connect();
console.log(`Migrating the ${connection.kind} database…`);
await connection.migrate();
console.log("Done.");
process.exit(0);
