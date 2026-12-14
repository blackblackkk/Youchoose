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
    await client.query("ALTER TABLE portraits ENABLE ROW LEVEL SECURITY");
    await client.query("ALTER TABLE platform ENABLE ROW LEVEL SECURITY");
    await client.query("ALTER TABLE recordings ENABLE ROW LEVEL SECURITY");
    await client.query(
      "INSERT INTO platform VALUES(1,$1) ON CONFLICT DO NOTHING",
      [JSON.stringify(fresh())],
    );
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  }
  return transactions(client);
}

// The standalone Telegram worker uses the existing schema, never initializes a new one.
export function transactions(client) {
  let tail = Promise.resolve();
  return (fn) => {
    const task = tail.then(async () => {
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
    tail = task.catch(() => {});
    return task;
  };
}
