import { setupControl } from "./control.mjs";
import { setupActivity } from "./activity.mjs";
import { fresh } from "./dist/core.js";
export async function storage(client) {
  await client.query("BEGIN");
  try {
    await client.query(
      "CREATE TABLE IF NOT EXISTS platform(id integer PRIMARY KEY,data jsonb NOT NULL)",
    );
    await client.query(
      "CREATE TABLE IF NOT EXISTS recordings(id text PRIMARY KEY,video text NOT NULL)",
    );
    await client.query(
      "CREATE TABLE IF NOT EXISTS portraits(id text PRIMARY KEY,image text NOT NULL)",
    );
    await client.query(
      "CREATE TABLE IF NOT EXISTS yf_accounts(person_id text PRIMARY KEY, login text UNIQUE NOT NULL, salt text NOT NULL, verifier text NOT NULL)",
    );
    await client.query(
      "CREATE TABLE IF NOT EXISTS yf_sessions(token text PRIMARY KEY, person_id text NOT NULL REFERENCES yf_accounts(person_id) ON DELETE CASCADE, expires timestamptz NOT NULL)",
    );
    await client.query(
      "CREATE TABLE IF NOT EXISTS yf_telegram_sessions(token text PRIMARY KEY, person_id text NOT NULL, telegram_uid text NOT NULL, username text, account_only boolean NOT NULL, expires timestamptz NOT NULL)",
    );
    await client.query("ALTER TABLE yf_telegram_sessions ENABLE ROW LEVEL SECURITY");
    await client.query("ALTER TABLE yf_accounts ENABLE ROW LEVEL SECURITY");
    await client.query("ALTER TABLE yf_sessions ENABLE ROW LEVEL SECURITY");
    await client.query("ALTER TABLE portraits ENABLE ROW LEVEL SECURITY");
    await client.query("ALTER TABLE platform ENABLE ROW LEVEL SECURITY");
    await client.query("ALTER TABLE recordings ENABLE ROW LEVEL SECURITY");
    await client.query(
      "INSERT INTO platform VALUES(1,$1) ON CONFLICT DO NOTHING",
      [JSON.stringify(fresh())],
    );
    await setupActivity(client);
    await setupControl(client);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  }
  let tail = Promise.resolve();
  const schedule = (fn) => {
    const task = tail.then(fn);
    tail = task.catch(() => {});
    return task;
  };
  const transaction = (fn) =>
    schedule(async () => {
      await client.query("BEGIN");
      try {
        const s = (
          await client.query("SELECT data FROM platform WHERE id=1 FOR UPDATE")
        ).rows[0].data;
        const previous = JSON.stringify(s);
        const result = await fn(s, client);
        const next = JSON.stringify(s);
        if (previous !== next)
          await client.query("UPDATE platform SET data=$1 WHERE id=1", [next]);
        await client.query("COMMIT");
        return result;
      } catch (e) {
        await client.query("ROLLBACK");
        throw e;
      }
    });
  // Share the connection queue without loading or locking the application state.
  transaction.query = (sql, params) => schedule(() => client.query(sql, params));
  return transaction;
}
