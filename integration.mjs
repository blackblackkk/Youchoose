// Exercise the real HTTP handlers with an isolated PostgreSQL engine and synthetic videos.
import { PGlite } from "@electric-sql/pglite";
import pg from "pg";
import http from "node:http";
import { createHmac, generateKeyPairSync, sign } from "node:crypto";
import { verifyTelegramSignature } from "./telegram-auth.mjs";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import { defaultAvatar } from './dist/avatar.js';
import { miniInitData } from "./dist/core.js";
Object.assign(process.env, {
  BOT_TOKEN: "123:test",
  ADMIN_IDS: "98,99",
  ORIGIN: "https://example.org",
  BOT_ENABLED: "false",
  DATABASE_URL:
    "postgresql://test:test@aws-1-eu-west-1.pooler.supabase.com:5432/youchoose_test?sslmode=require",
  PORT: "0",
  HOST: "127.0.0.1",
});
const db = new PGlite();
const PostgreSQLClient = pg.Client;
let healthUnavailable = false;
pg.Client = class {
  constructor(config) {
    const client = new PostgreSQLClient(config);
    assert.equal(
      client.connectionParameters.host,
      "aws-1-eu-west-1.pooler.supabase.com",
    );
    assert.match(client.ssl.ca, /-----BEGIN CERTIFICATE-----/);
    assert.notEqual(client.ssl.rejectUnauthorized, false);
  }
  connect() {
    return db.waitReady;
  }
  query(statement, ...args) {
    if (typeof statement === "object") {
      if (healthUnavailable)
        return Promise.reject(Error("synthetic database failure"));
      return db.query(statement.text, ...args);
    }
    return db.query(statement, ...args);
  }
  on() {}
};
let server;
const create = http.createServer;
http.createServer = (...args) => (server = create(...args));
await import("./server.mjs");
if (!server.listening) await new Promise((r) => server.once("listening", r));
const base = "http://127.0.0.1:" + server.address().port;
const auth = (id, offset = 0) => {
  const q = new URLSearchParams({
    auth_date: Math.floor(Date.now() / 1000) + offset,
    user: JSON.stringify({ id }),
  });
  const secret = createHmac("sha256", "WebAppData")
    .update(process.env.BOT_TOKEN)
    .digest();
  q.set(
    "hash",
    createHmac("sha256", secret)
      .update([...q].map((x) => x.join("=")).join("\n"))
      .digest("hex"),
  );
  return q.toString();
};
async function call(id, x, status = 200) {
  const r = await fetch(base + "/api", {
    method: "POST",
    headers: { Authorization: id ? auth(id) : "invalid" },
    body: JSON.stringify(x),
  });
  const v = await r.json();
  assert.equal(r.status, status, v.error);
  return v;
}
try {
  const tables = await db.query(
    "SELECT relrowsecurity FROM pg_class WHERE relname IN ('platform','recordings')",
  );
  assert.deepEqual(
    tables.rows.map((row) => row.relrowsecurity),
    [true, true],
  );
  for (const unavailable of [false, true, false]) {
    healthUnavailable = unavailable;
    const response = await fetch(base + "/healthz");
    assert.equal(response.status, unavailable ? 503 : 200);
    assert.deepEqual(await response.json(), { ok: !unavailable });
  }
  for (const [path, mode] of [
    ["/", "web"],
    ["/mini", "mini"],
    ["/admin", "web"],
  ]) {
    const html = await (await fetch(base + path)).text();
    assert(html.includes('data-mode="' + mode + '"'));
  }
  const { privateKey, publicKey } = generateKeyPairSync("ed25519");
  const proof = new URLSearchParams({
    user: '{"id":1}',
    auth_date: "1780000000",
    chat_type: "sender",
  });
  const str =
    '123:WebAppData\nauth_date=1780000000\nchat_type=sender\nuser={"id":1}';
  proof.set(
    "signature",
    sign(null, Buffer.from(str), privateKey).toString("base64url"),
  );
  proof.set("hash", "ignored by public key check");
  assert(verifyTelegramSignature(proof, "123", publicKey));
  assert(!verifyTelegramSignature(proof, "124", publicKey));
  assert(!verifyTelegramSignature(proof, "123"));
  proof.set("user", '{"id":2}');
  assert(!verifyTelegramSignature(proof, "123", publicKey));
  const signed = auth(1);
  const fragment =
    "#" + new URLSearchParams({ tgWebAppData: signed, tgWebAppVersion: "8.0" });
  assert.equal(miniInitData("", fragment), signed);
  assert.equal(miniInitData(signed, "#ignored"), signed);
  assert.equal(miniInitData(undefined, "#nothing"), "");
  async function entry(launch, status) {
    const response = await fetch(base + "/api", {
      method: "POST",
      headers: { Authorization: miniInitData("", launch) },
      body: JSON.stringify({ op: "read" }),
    });
    assert.equal(response.status, status);
    return response.json();
  }
  assert.match((await entry("", 401)).error, /Не получены/);
  assert.match(
    (
      await entry(
        "#tgWebAppData=" +
          encodeURIComponent(signed.replace("hash=", "hash=ff")),
        401,
      )
    ).error,
    /подпись/,
  );
  assert.match(
    (await entry("#tgWebAppData=" + encodeURIComponent(auth(1, -3700)), 401))
      .error,
    /устарел/,
  );
  assert.ok((await entry(fragment, 200)).me);
  await call(0, { op: "read" }, 401);
  await call(1, { op: "challenge" }, 400);
  const draft = {
    op: "saveDraft",
    adult: true,
    sex: "w",
    age: 25,
    name: "Test",
    country: "RU",
    city: "Test",
    bio: "Test",
  };
  await call(1, { ...draft, age: 17 }, 400);
  await call(1, draft);
  assert.equal((await call(1, { op: "read" })).me.draft.name, "Test");
  assert.equal((await call(99, { op: "read" })).admin.profiles.length, 0);
  const stale = await call(1, { op: "challenge" });
  await call(1, { ...draft, name: "Updated" });
  await call(1, { op: "profile", token: stale.token, consent: true }, 400);
  const c = await call(1, { op: "challenge" });
  await call(98, draft);
  const challenge = await call(98, { op: "challenge" });
  const profile = { op: "profile", token: challenge.token, consent: true };
  const mp4 = execFileSync("ffmpeg", [
    "-loglevel",
    "error",
    "-f",
    "lavfi",
    "-i",
    "color=black:s=128x128:r=24",
    "-t",
    "5",
    "-c:v",
    "libx264",
    "-movflags",
    "frag_keyframe+empty_moov+default_base_moof",
    "-f",
    "mp4",
    "pipe:1",
  ]).toString("base64");
  const video =
    "data:video/webm;base64," +
    execFileSync("ffmpeg", [
      "-loglevel",
      "error",
      "-f",
      "lavfi",
      "-i",
      "color=black:s=128x128:r=24",
      "-t",
      "5",
      "-f",
      "webm",
      "pipe:1",
    ]).toString("base64");
  await new Promise((r) => setTimeout(r, 5000));
  assert.match(
    (
      await call(
        98,
        {
          ...profile,
          video:
            "data:video/mp4;base64," +
            Buffer.from("not a real video").toString("base64"),
        },
        400,
      )
    ).error,
    /Формат/,
  );
  const u = (
    await call(1, {
      op: "profile",
      token: c.token,
      video,
      consent: true,
    })
  ).me;
  assert.equal(u.name, "Updated");
  assert.equal(u.status, "pending");
  assert(!u.draft);
  await call(1, { op: "challenge" }, 400);
  await call(2, { op: "video", id: u.id }, 403);
  const decision = { op: "verify", id: u.id, revision: u.revision, accept: true };
  await call(1, decision, 403);
  await call(2, decision, 403);
  await call(99, { ...decision, revision: "obsolete" }, 403);
  assert.equal((await call(99, { op: "read" })).admin.profiles[0].id, u.id);
  assert.equal((await call(99, { op: "video", id: u.id })).video, video);
  await call(99, decision);
  await call(99, decision, 403);
  await call(99, { op: "video", id: u.id }, 403);
  assert.equal((await call(99, { op: "read" })).admin.profiles.length, 0);
  assert.equal((await db.query("SELECT * FROM recordings")).rows.length, 0);
  const ios = (
    await call(98, {
      ...profile,
      video: 'data:video/mp4; codecs="avc1.42E01E";base64,' + mp4,
    })
  ).me;
  assert.equal(ios.status, "pending");
  const ownQueue = await call(98, { op: "read" });
  assert.equal(ownQueue.me.status, "pending");
  assert(!ownQueue.admin.profiles.some((p) => p.id === ios.id));
  const otherQueue = await call(99, { op: "read" });
  assert(otherQueue.admin.profiles.some((p) => p.id === ios.id));
  await call(98, { op: "video", id: ios.id }, 403);
  assert.equal(
    (await call(99, { op: "video", id: ios.id })).video,
    "data:video/mp4;base64," + mp4,
  );
  await db.query("DELETE FROM recordings WHERE id=$1", [ios.id]);
  const missing = { ...decision, id: ios.id, revision: ios.revision };
  assert.match((await call(99, missing, 400)).error, /Видео не найдено/);
  const reason = "Видео нужно записать заново";
  await call(99, { ...missing, accept: false, reason });
  assert.equal((await call(98, { op: "read" })).me.reason, reason);
  assert((await call(1, { op: "read" })).access);
  await call(1, { op: "invoice", plan: "premium" }, 403);
  const adminReader = await call(99, { op: "read" });
  assert(adminReader.access && adminReader.staffAccess && !adminReader.staffProfileReady);
  const ownStaff = { ...draft, op: "saveStaffProfile", name: "Synthetic Staff" };
  await call(2, ownStaff, 400);
  const savedStaff = await call(99, ownStaff);
  assert(savedStaff.access && savedStaff.staffProfileReady);
  assert.equal(savedStaff.me.profileVerified, false);
  assert.equal(savedStaff.me.status, "new");
  const selections = { ...defaultAvatar(savedStaff.me), glasses: 2 };
  assert.deepEqual((await call(99, { op: "saveAvatar", avatar: selections })).me.avatar, selections);
  assert.equal((await call(2, { op: "read" })).me.avatar, undefined);
  assert.equal((await db.query("SELECT COUNT(*) AS n FROM recordings")).rows[0].n, 0);
  assert.equal((await fetch(base + "/avatar.js")).status, 200);
  const demo = await fetch(base + "/demo?woman");
  assert.equal(demo.status, 200);
  assert.match(demo.headers.get("x-robots-tag"), /noindex/);
  const demoHtml = await demo.text();
  assert.match(demoHtml, /data-mode="demo"/);
  assert.doesNotMatch(demoHtml, /telegram-web-app\.js/);
  assert.match(await (await fetch(base + "/mini")).text(), /data-mode="mini"/);
  const untouched = JSON.stringify((await db.query("SELECT data FROM platform WHERE id=1")).rows[0].data);
  await call(0, { op: "previewStaffFeed", sex: "w" }, 401);
  await call(1, { op: "previewStaffFeed", sex: "w" }, 403);
  await call(99, { op: "previewStaffFeed", sex: "unknown" }, 400);
  for (const sex of ["w", "m"])
    assert.deepEqual(await call(99, { op: "previewStaffFeed", sex }), { ads: [] });
  assert.equal(JSON.stringify((await db.query("SELECT data FROM platform WHERE id=1")).rows[0].data), untouched);
  console.log(
    "HTTP auth, Mini App, synthetic video, review permissions and removal passed",
  );
  process.exit(0);
} catch (e) {
  console.error(e);
  process.exit(1);
}
