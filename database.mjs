import pg from "pg";
import { fileURLToPath } from "node:url";

export function databaseClient(connectionString) {
  const database = new URL(connectionString);
  if (/^aws-\d+-[a-z0-9-]+\.pooler\.supabase\.com$/i.test(database.hostname)) {
    database.searchParams.delete("uselibpqcompat");
    database.searchParams.set("sslmode", "verify-full");
    database.searchParams.set(
      "sslrootcert",
      fileURLToPath(new URL("./certs/supabase-root-2021.crt", import.meta.url)),
    );
  }
  return new pg.Client({
    connectionString: database.toString(),
    connectionTimeoutMillis: 10000,
  });
}
