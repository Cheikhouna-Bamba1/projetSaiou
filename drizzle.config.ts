import { defineConfig } from "drizzle-kit";

// `npm run db:generate` n'a pas besoin de la base ; les migrations s'appliquent
// avec `npm run db:migrate` (src/db/migrate.ts, rôle app_migrator).
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  casing: "snake_case",
});
