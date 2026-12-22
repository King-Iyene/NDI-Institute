import { defineConfig } from "drizzle-kit";
import fs from "fs";
import path from "path";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL, ensure the database is provisioned");
}

const databaseUrl: string = process.env.DATABASE_URL;

// SAFEGUARD 1: only touch the tables this app owns.
// The production database is shared with other apps (KSF website, E-Library,
// Techive, ...). Without a filter, `drizzle-kit push` drops every table that is
// not in this schema. The list is read from the schema files so it stays in
// step when a table is added or removed.
const schemaDir = path.join(__dirname, "./src/schema");
const ownTables = fs
  .readdirSync(schemaDir)
  .filter((file) => file.endsWith(".ts"))
  .flatMap((file) =>
    [
      ...fs
        .readFileSync(path.join(schemaDir, file), "utf8")
        .matchAll(/pgTable\(\s*["']([a-z0-9_]+)["']/g),
    ].map((match) => match[1]),
  );

if (ownTables.length === 0) {
  throw new Error(
    `No pgTable(...) definitions found in ${schemaDir}; refusing to run without a table filter.`,
  );
}

// SAFEGUARD 2: never push to the shared Supabase database by accident.
// `push` can also change row level security on the tables above, which would
// expose them. Take a backup, then set the override on purpose:
//   ALLOW_PUSH_TO_SUPABASE=I_HAVE_A_BACKUP pnpm --filter db push
const pointsAtSupabase = /supabase\.(co|com)/i.test(databaseUrl);
if (
  process.argv.includes("push") &&
  pointsAtSupabase &&
  process.env.ALLOW_PUSH_TO_SUPABASE !== "I_HAVE_A_BACKUP"
) {
  throw new Error(
    "Refusing to run `drizzle-kit push` against the shared Supabase database. " +
      "It can drop tables used by other apps and change row level security. " +
      "Take a backup first, then run with ALLOW_PUSH_TO_SUPABASE=I_HAVE_A_BACKUP.",
  );
}

export default defineConfig({
  schema: path.join(__dirname, "./src/schema/index.ts"),
  dialect: "postgresql",
  dbCredentials: {
    url: databaseUrl,
  },
  schemaFilter: ["public"],
  tablesFilter: ownTables,
});
