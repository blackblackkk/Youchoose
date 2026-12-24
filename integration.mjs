// Exercise the real HTTP handlers with an isolated PostgreSQL engine and synthetic videos.
import { PGlite } from "@electric-sql/pglite";
import pg from "pg";
import http from "node:http";
import { createHmac, generateKeyPairSync, sign } from "node:crypto";
import { parseBotToken, verifyTelegramSignature } from "./telegram-auth.mjs";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import { landing, homeScreenHelp } from "./dist/browser.js";
import { defaultAvatar } from "./dist/avatar.js";
import { storage } from "./store.mjs";
import { questions, interests } from "./dist/core.js";
import { miniInitData } from "./dist/core.js";
const fixtureToken = "123456789:" + "test_".repeat(7);
assert.equal(parseBotToken(fixtureToken), fixtureToken);
assert.equal(parseBotToken("bot" + fixtureToken), fixtureToken);
assert.equal(
  parseBotToken("Token:\n" + fixtureToken + "\nKeep private"),
  fixtureToken,
);
assert.equal(
  parseBotToken("  BOT_TOKEN=«" + fixtureToken + "» "),
  fixtureToken,
);
assert.equal(parseBotToken(fixtureToken + " " + fixtureToken), undefined);
assert.equal(parseBotToken(fixtureToken + fixtureToken), undefined);
assert.equal(parseBotToken("@Youfoundappbot"), undefined);
assert.equal(parseBotToken("123:missing"), undefined);
Object.assign(process.env, {
  GOOGLE_CLIENT_ID: "google-test",
  GOOGLE_CLIENT_SECRET: "fixture",
  APPLE_CLIENT_ID: "apple-test",
  APPLE_CLIENT_SECRET: "fixture",
  BOT_TOKEN: " BOT_TOKEN='" + fixtureToken + "' ",
  ADMIN_IDS: "98,99",
  ORIGIN: "https://example.org",
  BOT_ENABLED: "false",
  TG_CLIENT_SECRET: "synthetic-oidc-secret",
  MERCHANT: "synthetic-merchant",
  CHECKOUT_ENABLED: "true",
  PAY_KEY: "synthetic-processing-key",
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
const photo = execFileSync("ffmpeg", [
  "-loglevel",
  "error",
  "-f",
  "lavfi",
  "-i",
  "color=red:s=360x480",
  "-frames:v",
  "1",
  "-f",
  "mjpeg",
  "pipe:1",
]);
let circle, reply;
const realFetch = globalThis.fetch;
let channelStatus = "member",
  checks = 0;
const oidc = generateKeyPairSync("ed25519");
const webBuyer = 12345;
let socialNonce;
const socialKeys = generateKeyPairSync("rsa", { modulusLength: 2048 });
let merchantInvoice,
  merchantPaid = false,
  merchantWrongAmount = false;
globalThis.fetch = async (target, options) => {
  const url = new URL(target);
  if (
    [
      "www.googleapis.com",
      "oauth2.googleapis.com",
      "appleid.apple.com",
    ].includes(url.hostname)
  ) {
    if (url.pathname.endsWith("/keys") || url.pathname.endsWith("/certs"))
      return Response.json({
        keys: [
          { ...socialKeys.publicKey.export({ format: "jwk" }), kid: "local" },
        ],
      });
    const google = url.hostname === "oauth2.googleapis.com";
    assert.equal(!!options.body.get("code_verifier"), google);
    const enc = (obj) => Buffer.from(JSON.stringify(obj)).toString("base64url");
    const now = Math.floor(Date.now() / 1000);
    const payload =
      enc({ alg: "RS256", kid: "local" }) +
      "." +
      enc({
        sub: "subject",
        nonce: socialNonce,
        iss: google
          ? "https://accounts.google.com"
          : "https://appleid.apple.com",
        aud: google ? "google-test" : "apple-test",
        iat: now,
        exp: now + 3600,
      });
    return Response.json({
      id_token:
        payload +
        "." +
        sign("sha256", Buffer.from(payload), socialKeys.privateKey).toString(
          "base64url",
        ),
    });
  }
  if (url.hostname === "api.telegram.org") {
    if (url.pathname.endsWith("/getFile")) {
      const name = JSON.parse(options.body).file_id;
      return Response.json({
        ok: true,
        result: {
          file_path: name,
          file_size: name === "image.jpg" ? photo.length : circle.length,
        },
      });
    }
    if (url.pathname.endsWith("/image.jpg")) return new Response(photo);
    if (url.pathname.endsWith("/circle.mp4")) return new Response(circle);
    if (url.pathname.endsWith("/sendMessage")) {
      reply = JSON.parse(options.body).text;
      return Response.json({ ok: true, result: true });
    }
    assert.equal(url.pathname, "/bot" + fixtureToken + "/getChatMember");
    const { chat_id, user_id } = JSON.parse(options.body);
    assert.equal(chat_id, "@youfounddating");
    checks++;
    if (channelStatus === "error")
      return Response.json({ ok: false, error_code: 400 });
    return Response.json({
      ok: true,
      result: { status: channelStatus, user: { id: user_id } },
    });
  }
  if (url.hostname === "oauth.telegram.org") {
    if (url.pathname === "/.well-known/jwks.json")
      return Response.json({
        keys: [{ ...oidc.publicKey.export({ format: "jwk" }), kid: "local" }],
      });
    assert.equal(url.pathname, "/token");
    assert.equal(options.body.get("grant_type"), "authorization_code");
    assert(options.body.get("code_verifier"));
    const enc = (obj) => Buffer.from(JSON.stringify(obj)).toString("base64url");
    const now = Math.floor(Date.now() / 1000);
    const token =
      enc({ alg: "EdDSA", kid: "local" }) +
      "." +
      enc({
        iss: "https://oauth.telegram.org",
        aud: fixtureToken.split(":")[0],
        sub: String(webBuyer),
        id: webBuyer,
        iat: now,
        exp: now + 3600,
      });
    return Response.json({
      id_token:
        token +
        "." +
        sign(null, Buffer.from(token), oidc.privateKey).toString("base64url"),
    });
  }
  if (url.hostname === "api.cryptomus.com") {
    const input = JSON.parse(options.body);
    assert.equal(options.headers.merchant, "synthetic-merchant");
    if (url.pathname.endsWith("/info"))
      assert.equal(input.uuid, merchantInvoice.uuid);
    else {
      assert.equal(input.url_success, "https://example.org/subscribe");
      merchantInvoice = {
        ...input,
        uuid: "synthetic-invoice",
        url: "https://example.org/test-invoice",
      };
    }
    return Response.json({
      state: 0,
      result: {
        ...merchantInvoice,
        payment_status: merchantPaid ? "paid" : "pending",
        payer_currency: "USDT",
        payment_amount: merchantPaid
          ? merchantWrongAmount
            ? "49.99"
            : "70.00"
          : "0.00",
      },
    });
  }
  assert.equal(url.hostname, "127.0.0.1");
  return realFetch(target, options);
};
let server;
const create = http.createServer;
http.createServer = (...args) => (server = create(...args));
await import("./server.mjs");
const { handleUpdate } = await import("./bot.mjs");
const tx = await storage(db);
let mid = 10;
const send = async (id, extra) => {
  reply = "";
  await handleUpdate(
    {
      message: {
        chat: { type: "private", id },
        from: { id },
        date: Math.floor(Date.now() / 1000),
        message_id: mid++,
        ...extra,
      },
    },
    tx,
  );
  return reply;
};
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
  const guestPage = await (await fetch(base + "/")).text();
  assert.match(guestPage, /data-guest="true"/);
  assert.doesNotMatch(guestPage, /Начать|together\.webp|data-act="signup"/);
  assert.match(guestPage, /src="\/lens\.webp"/);
  assert.match(guestPage, /data-act="webInstall"/);
  assert.match(guestPage, /rel="apple-touch-icon"/);
  const icon = await fetch(base + "/apple-touch-icon.png");
  assert.equal(icon.headers.get("content-type"), "image/png");
  const png = Buffer.from(await icon.arrayBuffer());
  assert.equal(png.readUInt32BE(16), 180);
  assert.equal(png.readUInt32BE(20), 180);
  assert.match(homeScreenHelp((ru) => ru), /<details open><summary>iPhone/);
  assert.match(homeScreenHelp((_, en) => en, true), /<details open><summary>Android/);
  assert.match(guestPage, /Найдите/);
  assert.doesNotMatch(guestPage, /yf-motion|data-act="motion"/);
  const miniLanding = landing({
    tr: (ru) => ru,
    b: (label, action) => `<button data-act="${action}">${label}</button>`,
    picker: '<span class="language-picker"></span>',
    mini: true,
  });
  assert.doesNotMatch(miniLanding.header, /yf-motion|data-act="motion"/);
  assert.match(miniLanding.header, /language-picker/);
  assert.match(miniLanding.main, /src="\/lens\.webp"/);
  assert.doesNotMatch(miniLanding.main, /webInstall/);
  assert.match(miniLanding.main, /data-act="chooseSex"/);
  assert.match(miniLanding.main, /data-act="webConnect"/);
  assert.match(guestPage, /Войти через Google/);
  assert.match(guestPage, /Войти через Apple/);
  assert.match(guestPage, /Войти через Telegram/);
  assert.match(guestPage, /Войти через Email/);
  assert.doesNotMatch(guestPage, /через TON/i);
  assert.match(guestPage, /id="more-logins" hidden/);
  assert.doesNotMatch(guestPage, /t.me\//);
  for (const path of ["/browser.js", "/lens.webp"])
    assert.equal((await fetch(base + path)).status, 200);
  const places = await fetch(base + "/cities.txt");
  assert.equal(places.status, 200);
  assert.match(await places.text(), /RU\tSaint Petersburg\tСанкт-Петербург/);
  for (const asset of ["/places.js", "/suggest.js"]) {
    const res = await fetch(base + asset);
    assert.equal(res.status, 200);
    assert.match(res.headers.get("content-type"), /javascript/);
  }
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
    ["/subscribe", "web"],
  ]) {
    const html = await (await fetch(base + path)).text();
    assert(html.includes('data-mode="' + mode + '"'));
    assert(html.includes('data-bot="Youfoundappbot"'));
  }
  for (const asset of [
    "youfound.svg",
    "youfound-icon.svg",
    "youfound.jpg",
    "youfound-avatar.jpg",
  ]) {
    const response = await fetch(base + "/" + asset);
    assert.equal(response.status, 200);
    assert.equal(
      response.headers.get("content-type"),
      asset.endsWith(".svg") ? "image/svg+xml" : "image/jpeg",
    );
    assert((await response.arrayBuffer()).byteLength > 300);
  }
  const branded = await (await fetch(base + "/mini")).text();
  assert.match(branded, /You Found · Объявления/);
  assert.match(branded, /youfound-icon\.svg/);
  assert.doesNotMatch(branded, /youchoose/i);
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
  assert.equal(checks, 0);
  channelStatus = "left";
  assert.equal((await entry(fragment, 403)).channel, "required");
  assert.equal(
    (await call(1, { op: "saveDraft", id: "99", user_id: 99 }, 403)).channel,
    "required",
  );
  channelStatus = "error";
  assert.equal((await entry(fragment, 503)).channel, "unavailable");
  channelStatus = "member";
  assert.ok((await entry(fragment, 200)).me);
  channelStatus = "kicked";
  assert.equal((await call(1, { op: "read" }, 403)).channel, "required");
  channelStatus = "member";
  await call(0, { op: "read" }, 401);
  await call(1, { op: "challenge" }, 400);
  const draft = {
    op: "register",
    consent: true,
    interests: interests.slice(0, 2),
    ...Object.fromEntries(
      Object.entries(questions).map(([k, arr]) => [k, arr[0]]),
    ),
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
  await call(1, { op: "challenge" }, 400);
  await call(1, { ...draft, pace: "" }, 400);
  await call(1, { ...draft, op: "saveDraft" }, 400);
  await call(1, { op: "profile", consent: true }, 400);
  await call(1, { op: "uploadPhoto" }, 403);
  await call(1, { op: "removePhoto" }, 403);
  await call(1, { op: "manager", manager: "@TestManager" }, 400);
  await call(99, { op: "manager", manager: "@TestManager" });
  const guy = await call(42, { ...draft, sex: "m" });
  assert.equal(guy.manager, "TestManager");
  assert(
    !guy.me.profileVerified && !guy.me.draft && !guy.access && !guy.me.photo,
  );
  assert.match(await send(42, { text: "/status" }), /TestManager/);
  const ownPhoto = (
    await call(42, {
      op: "uploadPhoto",
      image: "data:image/jpeg;base64," + photo.toString("base64"),
    })
  ).me.photo;
  assert(ownPhoto);
  assert((await call(42, { op: "photos", keys: [ownPhoto] }))[ownPhoto]);
  await call(42, { op: "removePhoto" });
  assert.deepEqual(await call(42, { op: "photos", keys: [ownPhoto] }), {});
  await call(1, { ...draft, name: "Updated" });
  await call(98, draft);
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
  circle = Buffer.from(mp4, "base64");
  const circleMessage = { video_note: { file_id: "circle.mp4", duration: 5 } };
  const photoMessage = {
    photo: [{ file_id: "image.jpg", width: 360, height: 480 }],
  };
  // Entry from "Create listing": no public profile or feed until both gates pass.
  const begin = { op: "beginEntry", adult: true, sex: "m" };
  const man = { ...draft, sex: "m" };
  const womenTrial = { op: "redeemTrial", code: "  lady90  ", days: 365, amount: 0 };
  const womenTerms = [{ months: 1, days: 30, price: 30 }];
  await call(77, { ...begin, adult: false }, 400);
  const payment = await call(77, begin);
  assert.deepEqual(payment.me.guide, { closed: false });
  assert.equal(payment.entryStep, "payment");
  assert(!payment.access && !payment.me.name && !payment.me.draft);
  assert.equal(payment.basePrice, 70);
  assert.deepEqual(payment.baseOptions, [{months:1,days:30,price:70},{months:3,days:90,price:120}]);
  await call(77, womenTrial, 400);
  await call(77, man, 400);
  await call(77, { op: "post" }, 400);
  await call(77, { op: "changeEntry" });
  await call(77, begin);
  const statusNotice = await send(77, { text: "/status" });
  assert.match(statusNotice, /TestManager/);
  assert(statusNotice.includes(payment.me.paymentCode));
  assert.match(statusNotice, /1 месяц · \$70/);
  assert.match(statusNotice, /3 месяца · \$120/);
  await tx((s) => { s.settings.discount = 10; });
  const discountedStatus = await send(77, { text: "/status" });
  assert.match(discountedStatus, /1 месяц · \$63/);
  assert.match(discountedStatus, /3 месяца · \$108/);
  await tx((s) => { s.settings.discount = 0; });
  assert(
    (await call(99, { op: "read" })).admin.users.some(
      (p) => p.paymentCode === payment.me.paymentCode && p.id === payment.me.id,
    ),
  );
  assert.equal((await call(77, { op: "read" })).access, false);
  const miniRequest = await call(77, { op: "paymentOpened" });
  assert(miniRequest.me.managerRequest && !miniRequest.access);
  assert.equal((await call(77, { op: "paymentOpened" })).me.managerRequest, miniRequest.me.managerRequest);
  await call(77, { op: "requestManager" }, 400);
  const miniApproval = {
    op: "approveAccessRequest",
    id: payment.me.id,
    requestAt: miniRequest.me.accessRequestedAt,
    days: 30,
    paymentConfirmed: true,
  };
  await call(77, miniApproval, 400);
  await call(99, { ...miniApproval, paymentConfirmed: false }, 400);
  await call(99, miniApproval);
  await call(99, miniApproval, 400);
  await call(77, { op: "changeEntry" }, 400);
  const paidEntry = await call(77, { op: "read" });
  assert.equal(paidEntry.entryStep, "details");
  assert(!paidEntry.access);
  await call(77, draft, 400);
  assert((await call(77, man)).access);
  await call(77, begin, 400);
  const verify = { ...begin, sex: "w", consent: true };
  await call(78, { ...verify, consent: false }, 400);
  assert.match(await send(78, photoMessage), /согласие/);
  const media = await call(78, verify);
  assert(media.me.privacyAt && !media.me.name && !media.access);
  assert.equal(media.entryStep, "media");
  await call(78, draft, 400);
  await call(78, womenTrial, 400);
  await call(78, { op: "requestManager" }, 400);
  assert.match(await send(78, { text: "/start verify" }), /фото/);
  for (const accept of [false, true]) {
    assert.match(await send(78, photoMessage), /Фото получено/);
    assert.match(await send(78, circleMessage), /ручную проверку/);
    const queued = await call(78, { op: "read" });
    assert.equal(queued.entryStep, "pending");
    await call(78, womenTrial, 400);
    await call(78, { op: "paymentOpened" }, 400);
    await call(78, draft, 400);
    await call(78, { op: "changeEntry" }, 400);
    const decision = {
      op: "verify",
      id: queued.me.id,
      revision: queued.me.revision,
      accept,
      reason: "Retry",
    };
    await call(99, decision);
    const result = await call(78, { op: "read" });
    assert(!result.access);
    if (!accept) {
      assert.equal(result.entryStep, "consent");
      assert(!result.me.photo);
      await call(78, womenTrial, 400);
      await call(78, begin, 400);
      await call(78, verify);
    } else {
      assert.equal(result.entryStep, "payment");
      assert.equal(result.basePrice, 30);
      assert.deepEqual(result.baseOptions, womenTerms);
      assert(!JSON.stringify(result).includes("LADY90"));
      await call(78, draft, 400);
      const notice = await send(78, { text: "/status" });
      assert.match(notice, /1 месяц · \$30/);
      assert.doesNotMatch(notice, /3 месяца|LADY90/);
      const opened = await call(78, { op: "paymentOpened" });
      assert(opened.me.accessRequestedAt && !opened.access);
      const request = (await call(99, { op: "read" })).admin.accessRequests
        .find((r) => r.id === result.me.id);
      assert.equal(request.sex, "w");
      assert.deepEqual(request.options, womenTerms);
      assert.equal(request.paymentCode, result.me.paymentCode);
      assert.equal((await call(78, { op: "paymentOpened" })).me.accessRequestedAt, request.at);
      const confirm = { ...miniApproval, id: request.id, requestAt: request.at };
      await call(99, { ...confirm, days: 90 }, 400);
      await call(99, { ...confirm, op: "grant", plan: "base", days: 90 }, 400);
      await call(99, { ...confirm, paymentConfirmed: false }, 400);
      await call(99, confirm);
      await call(99, confirm, 400);
      const paidWoman = await call(78, { op: "read" });
      assert.equal(paidWoman.entryStep, "details");
      assert(!paidWoman.access && !paidWoman.me.managerRequest);
      assert(Math.abs(paidWoman.me.base - Date.now() - 30 * 86400000) < 5000);
      await call(78, man, 400);
      const completed = await call(78, draft);
      assert(
        completed.access &&
          completed.me.profileVerified &&
          !completed.entryStep &&
          !completed.me.draft,
      );
    }
  }
  assert.match(await send(1, circleMessage), /фото/);
  assert.match(await send(1, photoMessage), /Фото получено/);
  assert.match(
    await send(1, { ...circleMessage, forward_origin: { type: "user" } }),
    /пересылки/,
  );
  assert.match(await send(1, { video_note: { duration: 1 } }), /4–10/);
  await call(1, { ...draft, name: "Updated" });
  assert.match(await send(1, circleMessage), /фото/);
  await send(1, photoMessage);
  assert.match(await send(1, circleMessage), /ручную проверку/);
  assert.match(await send(1, circleMessage), /уже у модератора/);
  const u = (await call(1, { op: "read" })).me;
  assert(u.photo && !u.challenge);
  assert.deepEqual(await call(2, { op: "photos", keys: [u.photo] }), {});
  assert.match(
    (await call(99, { op: "photos", keys: [u.photo] }))[u.photo],
    /^data:image/,
  );
  assert.equal(u.name, "Updated");
  assert.equal(u.status, "pending");
  assert(!u.draft);
  await call(1, { op: "challenge" }, 400);
  await call(2, { op: "video", id: u.id }, 403);
  const decision = {
    op: "verify",
    id: u.id,
    revision: u.revision,
    accept: true,
  };
  await call(1, decision, 403);
  await call(2, decision, 403);
  await call(99, { ...decision, revision: "obsolete" }, 403);
  assert.equal((await call(99, { op: "read" })).admin.profiles[0].id, u.id);
  assert.match(
    (await call(99, { op: "video", id: u.id })).video,
    /^data:video\/mp4/,
  );
  await call(99, decision);
  await call(99, decision, 403);
  await call(99, { op: "video", id: u.id }, 403);
  // A verified, already completed profile also needs a basic subscription.
  const verifiedWoman = await call(1, { op: "read" });
  assert(verifiedWoman.me.profileVerified && !verifiedWoman.access);
  assert.deepEqual(verifiedWoman.baseOptions, womenTerms);
  await call(99, { op: "toggleCode", id: "LADY90" });
  await call(1, womenTrial, 400);
  await call(99, { op: "toggleCode", id: "LADY90" });
  const activatedWoman = await call(1, womenTrial);
  assert(activatedWoman.access);
  assert(Math.abs(activatedWoman.me.base - Date.now() - 90 * 86400000) < 5000);
  await call(1, womenTrial, 400);
  assert.equal((await call(99, { op: "read" })).admin.profiles.length, 0);
  assert.equal((await db.query("SELECT * FROM recordings")).rows.length, 0);
  await send(98, photoMessage);
  await send(98, circleMessage);
  const ios = (await call(98, { op: "read" })).me;
  assert.equal(ios.status, "pending");
  const ownQueue = await call(98, { op: "read" });
  assert.equal(ownQueue.me.status, "pending");
  assert(!ownQueue.admin.profiles.some((p) => p.id === ios.id));
  const otherQueue = await call(99, { op: "read" });
  assert(otherQueue.admin.profiles.some((p) => p.id === ios.id));
  await call(98, { op: "video", id: ios.id }, 403);
  assert.match(
    (await call(99, { op: "video", id: ios.id })).video,
    /^data:video\/mp4/,
  );
  await db.query("DELETE FROM recordings WHERE id=$1", [ios.id]);
  const missing = { ...decision, id: ios.id, revision: ios.revision };
  assert.match((await call(99, missing, 400)).error, /Видео не найдено/);
  const reason = "Видео нужно записать заново";
  await call(99, { ...missing, accept: false, reason });
  assert.equal((await call(98, { op: "read" })).me.reason, reason);
  assert.deepEqual(await call(99, { op: "photos", keys: [ios.photo] }), {});
  assert(
    (await call(99, { op: "grant", id: guy.me.id, plan: "base", days: 30 }))
      .admin,
  );
  assert((await call(42, { op: "read" })).access);
  assert((await call(1, { op: "read" })).access);
  await call(1, { op: "invoice", plan: "premium" }, 403);
  const adminReader = await call(99, { op: "read" });
  assert(
    adminReader.access &&
      adminReader.staffAccess &&
      !adminReader.staffProfileReady,
  );
  const ownStaff = {
    ...draft,
    op: "saveStaffProfile",
    name: "Synthetic Staff",
  };
  await call(2, ownStaff, 400);
  const savedStaff = await call(99, ownStaff);
  assert(savedStaff.access && savedStaff.staffProfileReady);
  assert.equal(savedStaff.me.profileVerified, false);
  assert.equal(savedStaff.me.status, "new");
  const selections = { ...defaultAvatar(savedStaff.me), glasses: 2 };
  assert.deepEqual(
    (await call(99, { op: "saveAvatar", avatar: selections })).me.avatar,
    selections,
  );
  assert.equal((await call(2, { op: "read" })).me.avatar, undefined);
  assert.equal(
    (await db.query("SELECT COUNT(*) AS n FROM recordings")).rows[0].n,
    0,
  );
  assert.equal((await fetch(base + "/avatar.js")).status, 200);
  const demo = await fetch(base + "/demo?woman");
  assert.equal(demo.status, 200);
  assert.match(demo.headers.get("x-robots-tag"), /noindex/);
  const demoHtml = await demo.text();
  assert.match(demoHtml, /data-mode="demo"/);
  assert.doesNotMatch(demoHtml, /telegram-web-app\.js/);
  const miniHtml = await (await fetch(base + "/mini")).text();
  assert.match(miniHtml, /data-mode="mini"/);
  assert.doesNotMatch(miniHtml, /apple-touch-icon|webInstall/);
  const untouched = JSON.stringify(
    (await db.query("SELECT data FROM platform WHERE id=1")).rows[0].data,
  );
  await call(0, { op: "previewStaffFeed", sex: "w" }, 401);
  await call(1, { op: "previewStaffFeed", sex: "w" }, 403);
  await call(99, { op: "previewStaffFeed", sex: "unknown" }, 400);
  for (const sex of ["w", "m"])
    assert.deepEqual(await call(99, { op: "previewStaffFeed", sex }), {
      ads: [],
    });
  assert.equal(
    JSON.stringify(
      (await db.query("SELECT data FROM platform WHERE id=1")).rows[0].data,
    ),
    untouched,
  );
  // Real route/auth/storage flow; all external responses and account data are synthetic.
  const login = await fetch(base + "/login?return=subscribe", {
    redirect: "manual",
  });
  assert.equal(login.status, 303);
  const stateParam = new URL(login.headers.get("location")).searchParams.get(
    "state",
  );
  const callback = await fetch(
    base + "/callback?state=" + stateParam + "&code=local",
    {
      redirect: "manual",
      headers: { cookie: login.headers.get("set-cookie").split(";")[0] },
    },
  );
  assert.equal(callback.status, 303);
  assert.equal(callback.headers.get("location"), "/subscribe");
  const cookie = callback.headers.get("set-cookie").split(";")[0];
  const freshlyLoadedWeb = await import("./web.mjs?restart-fixture");
  const persistedAuth = await freshlyLoadedWeb.webUser({
    headers: {
      cookie,
      origin: "https://example.org",
      "content-type": "application/json",
    },
  }, tx);
  assert.equal(persistedAuth.id, String(webBuyer));
  assert(persistedAuth.telegramPersonId && !persistedAuth.personId);
  const storedSessions = (await tx.query("SELECT token FROM yf_telegram_sessions")).rows;
  assert.equal(storedSessions.length, 1);
  assert.notEqual(storedSessions[0].token, cookie.split("=")[1]);

  const webCall = async (x, status = 200) => {
    const r = await fetch(base + "/web/api", {
      method: "POST",
      headers: {
        cookie,
        origin: "https://example.org",
        "content-type": "application/json",
      },
      body: JSON.stringify(x),
    });
    const data = await r.json();
    assert.equal(r.status, status, data.error);
    return data;
  };
  await webCall({ op: "quote", plan: "base" }, 400);
  const mutate = async (fn) => {
    const {
      rows: [{ data: s }],
    } = await db.query("SELECT data FROM platform WHERE id=1");
    fn(s);
    await db.query("UPDATE platform SET data=$1 WHERE id=1", [
      JSON.stringify(s),
    ]);
  };
  await call(webBuyer, { op: "read" });
  await mutate((s) => {
    Object.assign(
      s.users.find((u) => u.uid === String(webBuyer)),
      { sex: "m", name: "Synthetic Buyer", age: 28, status: "approved" },
    );
  });
  const price = await webCall({ op: "quote", plan: "base" });
  assert.deepEqual(price, { amount: 70, days: 30 });
  const created = await webCall({
    op: "invoice",
    plan: "base",
    expected: 70,
    days: 30,
  });
  assert.equal(created.billing.orders[0].status, "pending");
  const billId = created.billing.orders[0].id;
  await call(99, { op: "reviewPayment", id: billId }, 400);
  assert(!(await call(webBuyer, { op: "read" })).access);
  merchantPaid = true;
  merchantWrongAmount = true;
  const ageCheck = () =>
    mutate((s) => {
      s.orders.find((o) => o.id === billId).checked = 0;
    });
  await ageCheck();
  assert.equal(
    (await webCall({ op: "checkPayment" })).billing.orders[0].status,
    "hold",
  );
  merchantWrongAmount = false;
  await ageCheck();
  const paid = await webCall({ op: "checkPayment" });
  assert.equal(paid.billing.orders[0].review, "pending");
  assert(!paid.access);
  const {
    rows: [{ data: waiting }],
  } = await db.query("SELECT data FROM platform WHERE id=1");
  const notices = waiting.jobs.filter((j) => j.kind === "staff-payment-review");
  assert.deepEqual(notices.map((j) => j.uid).sort(), ["98", "99"]);
  assert(notices.every((j) => j.text.includes(billId)));
  await call(webBuyer, { op: "reviewPayment", id: billId }, 400);
  await call(99, { op: "reviewPayment", id: billId });
  assert((await call(webBuyer, { op: "read" })).access);
  await call(99, { op: "reviewPayment", id: billId }, 400);
  assert.equal(
    (await webCall({ op: "read" })).billing.orders[0].review,
    "granted",
  );
  await webCall({ op: "logout" });
  await webCall({ op: "read" }, 401);
  assert.equal((await tx.query("SELECT token FROM yf_telegram_sessions WHERE telegram_uid=$1", [String(webBuyer)])).rows.length, 0);
  console.log(
    "Website login return, synthetic provider confirmation, staff payment notifications and one-time manual access verified",
  );
  console.log(
    "HTTP auth, Mini App, synthetic video, review permissions and removal passed",
  );
  // Password accounts share the same moderation queue and platform identity as the Mini App.
  const submitWeb = async (
    x,
    session = "",
    status = 200,
    origin = "https://example.org",
  ) => {
    const route = ["signup", "signin", "telegramCode"].includes(x.op)
      ? "/web/account"
      : "/web/api";
    const r = await fetch(base + route, {
      method: "POST",
      headers: { origin, cookie: session, "content-type": "application/json" },
      body: JSON.stringify(x),
    });
    const data = await r.json();
    assert.equal(r.status, status, x.op + " " + data.error);
    return {
      data,
      session: r.headers
        .getSetCookie()
        .find((s) =>
          s.startsWith(
            x.op === "telegramCode" ? "__Host-sid=" : "__Host-browser=",
          ),
        )
        ?.split(";")[0],
    };
  };
  const credentials = {
    op: "signup",
    login: "webTest",
    password: "synthetic-passphrase",
    consent: true,
  };
  await submitWeb(credentials, "", 401, "https://different.example");
  await submitWeb({ ...credentials, consent: false }, "", 400);
  const { session: one } = await submitWeb({
    ...credentials,
    id: "99",
    uid: "99",
  });
  assert(one);
  // Exercise virtual hosting with a real Host header, including the browser origin guard.
  function domainRequest(path, host, origin) {
    return new Promise((resolve, reject) => {
      const req = http.request(
        base + path,
        {
          method: origin ? "POST" : "GET",
          headers: {
            host,
            ...(origin && {
              origin,
              cookie: one,
              "content-type": "application/json",
            }),
          },
        },
        (res) => {
          res.resume();
          resolve(res);
        },
      );
      req.on("error", reject);
      req.end(origin ? JSON.stringify({ op: "read" }) : undefined);
    });
  }
  for (const host of ["youfound.in", "youchoose-club.onrender.com"]) {
    const origin = "https://" + host;
    assert.equal(
      (await domainRequest("/web/api", host, origin)).statusCode,
      200,
    );
    for (const route of ["/login", "/auth/google", "/auth/apple"]) {
      const res = await domainRequest(route, host);
      assert.equal(res.statusCode, 303);
      assert.equal(
        new URL(res.headers.location).searchParams.get("redirect_uri"),
        origin + (route === "/login" ? "" : route) + "/callback",
      );
    }
  }
  for (const host of [
    "youfound.in.fake.example",
    "youchoose-club.onrender.com",
  ]) {
    assert.equal(
      (await domainRequest("/web/api", host, "https://youfound.in")).statusCode,
      401,
    );
  }
  assert.equal(
    (await domainRequest("/web/api", "youfound.in", "https://example.org"))
      .statusCode,
    401,
  );
  console.log(
    "Custom domain, Render address, callback URLs and cross-origin rejection verified",
  );
  assert.doesNotMatch(
    await (await fetch(base + "/", { headers: { cookie: one } })).text(),
    /data-guest="true"/,
  );
  await submitWeb(credentials, "", 409);
  await submitWeb(
    { ...credentials, op: "signin", password: "incorrect-pass" },
    "",
    401,
  );
  const webAction = async (session, x, status) =>
    (await submitWeb(x, session, status)).data;
  const wUser = (await webAction(one, { op: "read" })).me;
  assert(wUser.uid.startsWith("web-") && wUser.role === "user");
  assert.equal((await webAction(one, verify)).entryStep, "media");
  await webAction(one, { op: "profile", consent: true, task: "fake" }, 400);
  const encoded = execFileSync("ffmpeg", [
    "-loglevel",
    "error",
    "-f",
    "lavfi",
    "-i",
    "color=blue:s=320x480:r=24",
    "-t",
    "5",
    "-threads",
    "1",
    "-c:v",
    "libvpx",
    "-f",
    "webm",
    "pipe:1",
  ]);
  // Generate the fixture before starting the four-second capture timer.
  const step = await webAction(one, { op: "webChallenge" });
  const videoInput = {
    op: "webVideo",
    token: step.token,
    image: "data:image/jpeg;base64," + photo.toString("base64"),
    video: encoded.toString("base64"),
    consent: true,
  };
  await webAction(one, videoInput, 400);
  await tx((s) => {
    s.users.find((u) => u.id === wUser.id).challenge.at -= 5100;
  });
  await webAction(one, { ...videoInput, token: "invalid" }, 400);
  await webAction(one, videoInput);
  await webAction(one, videoInput, 400);
  const queued = (await call(99, { op: "read" })).admin.profiles.find(
    (p) => p.id === wUser.id,
  );
  assert(queued);
  assert.equal((await webAction(one, { op: "read" })).entryStep, "pending");
  await webAction(one, womenTrial, 400);
  await call(99, {
    op: "verify",
    id: wUser.id,
    revision: queued.revision,
    accept: true,
  });
  const webPayment = await webAction(one, { op: "paymentOpened" });
  assert.equal(webPayment.entryStep, "payment");
  assert.deepEqual(webPayment.baseOptions, womenTerms);
  assert(webPayment.me.accessRequestedAt && !webPayment.access);
  await webAction(one, draft, 400);
  const freeMonths = await webAction(one, womenTrial);
  assert.equal(freeMonths.entryStep, "details");
  assert(!freeMonths.access && !freeMonths.me.managerRequest && !freeMonths.me.accessRequestedAt);
  assert(Math.abs(freeMonths.me.base - Date.now() - 90 * 86400000) < 5000);
  const promoOrders = freeMonths.billing.orders.filter((o) => o.code === "LADY90");
  assert.equal(promoOrders.length, 1);
  assert.equal(promoOrders[0].plan, "base");
  assert.equal(promoOrders[0].amount, 0);
  assert.equal(promoOrders[0].days, 90);
  assert.equal(promoOrders[0].review, "granted");
  await call(99, { ...miniApproval, id: wUser.id, requestAt: webPayment.me.accessRequestedAt }, 400);
  assert((await webAction(one, draft)).access);
  await webAction(one, { op: "quote", plan: "premium", code: "LADY90" }, 400);
  assert.equal(
    (
      await db.query("SELECT COUNT(*) AS n FROM recordings WHERE id=$1", [
        wUser.id,
      ])
    ).rows[0].n,
    0,
  );
  await call(82, { op: "read" });
  const deniedLink = await call(
    82,
    { ...credentials, op: "webConnect", password: "incorrect-pass" },
    401,
  );
  assert.equal(deniedLink.credentialError, true);
  assert.match(deniedLink.error, /Неверный логин или пароль/);
  const expiredMini = await call(
    null,
    { ...credentials, op: "webConnect" },
    401,
  );
  assert.equal(expiredMini.credentialError, undefined);
  await call(82, { ...credentials, op: "webConnect" });
  assert.equal((await call(82, { op: "read" })).me.id, wUser.id);
  assert.equal(
    (await call(82, { op: "read" })).me.paymentCode,
    wUser.paymentCode,
  );
  assert.equal((await webAction(one, { op: "read" })).me.uid, "82");
  assert.equal((await call(82, { op: "read" })).me.base, freeMonths.me.base);
  await tx((s) => {
    const linked = s.users.find((p) => p.id === wUser.id);
    assert(!linked.referralPaymentAt);
    linked.base = Date.now() - 1;
  });
  assert(!(await call(82, { op: "read" })).access);
  await call(82, womenTrial, 400);
  await webAction(one, womenTrial, 400);
  assert(!(await webAction(one, { op: "read" })).access);
  const renewal = await webAction(one, { op: "paymentOpened" });
  assert(renewal.me.accessRequestedAt && !renewal.access);
  await call(99, { ...miniApproval, id: wUser.id, requestAt: renewal.me.accessRequestedAt });
  const renewed = await webAction(one, { op: "read" });
  assert(renewed.access && renewed.me.profileVerified);
  assert(Math.abs(renewed.me.base - Date.now() - 30 * 86400000) < 5000);
  assert.equal((await call(82, { op: "read" })).me.base, renewed.me.base);
  console.log("Women’s verified monthly access, 90-day promo, expiry and linked-account reuse checked");
  await call(77, { ...credentials, op: "webConnect" }, 409);
  const mUser = (await call(77, { op: "read" })).me;
  await call(77, { ...credentials, op: "webSetup", login: "existing" });
  await call(99, { ...credentials, op: "webSetup", login: "admin_setup" }, 403);
  const { session: two } = await submitWeb({
    ...credentials,
    op: "signin",
    login: "EXISTING",
  });
  assert.equal((await webAction(two, { op: "read" })).me.id, mUser.id);
  assert.equal(
    (await webAction(two, { op: "read" })).me.paymentCode,
    payment.me.paymentCode,
  );
  await webAction(two, { op: "logout" });
  await webAction(two, { op: "read" }, 401);
  const { session: three } = await submitWeb({
    ...credentials,
    login: "payments",
  });
  // Check real authenticated entry routes without using production users or payments.
  const trial = { op: "redeemTrial", code: "  старт  ", days: 90, amount: 0 };
  const makeTrial = { op: "coupon", code: "СТАРТ", percent: 100, fixed: 0,
    days: 1, duration: 7, max: 2, sex: "m", plan: "base" };
  await call(99177, trial, 400); // not on the male payment step
  const trialMini = await call(99177, begin);
  await call(99177, trial, 400); // no configured code
  await call(99, makeTrial);
  await call(99177, { ...trial, code: "INVALID" }, 400);
  await call(99177, { op: "paymentOpened" });
  const activated = await call(99177, trial);
  assert.equal(activated.entryStep, "details");
  assert(Math.abs(activated.me.base - Date.now() - 86400000) < 5000);
  assert(!activated.me.managerRequest && !activated.me.accessRequestedAt);
  assert(!(await call(99, { op: "read" })).admin.accessRequests.some((entry) => entry.id === trialMini.me.id));
  assert((await call(99177, man)).access);
  await call(99177, { ...trial, code: "START" }, 400);
  assert.equal((await call(99177, { op: "read" })).me.base, activated.me.base);

  const { session: trialSession } = await submitWeb({ ...credentials, login: "trialweb" });
  assert.deepEqual((await webAction(trialSession, begin)).me.guide, { closed: false });
  assert.equal((await webAction(trialSession, { op: "finishGuide" })).me.guide.closed, true);
  assert.equal((await webAction(trialSession, { op: "read" })).me.guide.closed, true);
  await call(99, { op: "toggleCode", id: "СТАРТ" });
  await webAction(trialSession, trial, 400);
  await call(99, { op: "toggleCode", id: "СТАРТ" });
  const webTrial = await webAction(trialSession, { ...trial, code: "START" });
  assert.equal(webTrial.entryStep, "details");
  assert(Math.abs(webTrial.me.base - Date.now() - 86400000) < 5000);
  const completedTrialProfile = await webAction(trialSession, man);
  assert(completedTrialProfile.access && completedTrialProfile.me.guide.closed);
  await call(99178, begin);
  await call(99178, trial, 400); // cap reached
  await tx((s) => {
    const orders = s.orders.filter((o) => o.code === "СТАРТ");
    assert.equal(orders.length, 2);
    assert(orders.every((o) => o.amount === 0 && o.days === 1 && o.review === "granted"));
    const buyer = s.users.find((u) => u.id === trialMini.me.id);
    assert(!buyer.entryReminderAt && !buyer.referralPaymentAt);
  });
  const manEntry = await webAction(three, begin);
  assert(manEntry.me.paymentCode && !manEntry.access);
  assert.deepEqual(manEntry.baseOptions, payment.baseOptions);
  assert(
    (await call(99, { op: "read" })).admin.users.some(
      (p) =>
        p.paymentCode === manEntry.me.paymentCode && p.id === manEntry.me.id,
    ),
  );
  const webRequest = await webAction(three, { op: "paymentOpened" });
  assert(webRequest.me.managerRequest && !webRequest.access);
  assert.equal((await webAction(three, { op: "paymentOpened" })).me.managerRequest, webRequest.me.managerRequest);
  await webAction(three, { op: "requestManager" }, 400);
  await call(99, { op: "direct", id: manEntry.me.id, text: "Инструкция" });
  assert.equal(
    (await webAction(three, { op: "read" })).me.managerMessage,
    "Инструкция",
  );
  await call(99, { op: "role", id: manEntry.me.id, role: "mod" }, 400);
  const queue = (await call(99, { op: "read" })).admin.accessRequests;
  const queuedAccess = queue.find((item) => item.id === manEntry.me.id);
  assert(queuedAccess && queuedAccess.fromWeb && queuedAccess.at === webRequest.me.accessRequestedAt);
  await call(99, {
    op: "approveAccessRequest",
    id: queuedAccess.id,
    requestAt: queuedAccess.at,
    days: 90,
    paymentConfirmed: true,
  });
  assert(!(await call(99, { op: "read" })).admin.accessRequests.some((item) => item.id === queuedAccess.id));
  assert(Math.abs((await webAction(three, { op: "read" })).me.base - Date.now() - 90 * 86400000) < 5000);
  assert((await webAction(three, man)).access);
  assert(!JSON.stringify(await call(99, { op: "read" })).includes("verifier"));
  await webAction(three, { op: "delete" });
  await webAction(three, { op: "read" }, 401);
  await submitWeb({ ...credentials, op: "signin", login: "payments" }, "", 401);
  console.log(
    "Web signup, sign-in, site video, moderation, both linking directions, subscription, logout and deletion verified",
  );
  const email = { ...credentials, login: "Name+test@example.com" };
  const webByEmail = await submitWeb(email);
  const back = await submitWeb({
    ...email,
    login: email.login.toLowerCase(),
    op: "signin",
  });
  assert.equal(
    (await webAction(webByEmail.session, { op: "read" })).me.id,
    (await webAction(back.session, { op: "read" })).me.id,
  );
  await submitWeb({ ...email, login: "name@" }, "", 400);
  const telegram = (await call(4517, { op: "read" })).me;
  const getCode = async () =>
    (await send(4517, { text: "/start website" })).match(
      /<code>([A-Z2-9]+)<\/code>/,
    )[1];
  const old = await getCode();
  const code = await getCode();
  await submitWeb({ op: "telegramCode", code: old }, "", 401);
  const { session: tgSession } = await submitWeb({ op: "telegramCode", code });
  assert(tgSession);
  assert.equal((await webAction(tgSession, { op: "read" })).me.id, telegram.id);
  const persistedCode = await freshlyLoadedWeb.webUser({
    headers: {
      cookie: tgSession,
      origin: "https://example.org",
      "content-type": "application/json",
    },
  }, tx);
  assert.equal(persistedCode.personId, telegram.id);
  assert.equal(persistedCode.telegramPersonId, undefined);
  await tx.query("UPDATE yf_telegram_sessions SET expires=now()-interval '1 second' WHERE telegram_uid=$1", ["4517"]);
  await webAction(tgSession, { op: "read" }, 401);
  console.log("Website Telegram sessions survive module reload; expiry and logout verified");

  await submitWeb({ op: "telegramCode", code }, "", 401);
  assert.doesNotMatch(await send(99, { text: "/start website" }), /<code>/);
  const { issueCode, redeemCode } = await import("./login-code.mjs");
  assert.equal(redeemCode(issueCode("test", 10), 300010), undefined);
  const socialFlow = async (name, reject = false) => {
    const start = await fetch(base + "/auth/" + name, { redirect: "manual" });
    const next = new URL(start.headers.get("location"));
    assert.equal(
      next.searchParams.get("redirect_uri"),
      "https://example.org/auth/" + name + "/callback",
    );
    assert.equal(next.searchParams.get("response_type"), "code");
    const state = next.searchParams.get("state");
    socialNonce = reject ? "invalid" : next.searchParams.get("nonce");
    const callback = () =>
      fetch(base + "/auth/" + name + "/callback?code=example&state=" + state, {
        redirect: "manual",
        headers: { cookie: start.headers.getSetCookie()[0].split(";")[0] },
      });
    const result = await callback();
    assert.equal(
      result.headers.get("location"),
      reject ? "/?auth_error=1" : "/",
    );
    assert.equal((await callback()).headers.get("location"), "/?auth_error=1");
    if (!reject)
      return (
        await webAction(
          result.headers
            .getSetCookie()
            .find((s) => s.startsWith("__Host-browser="))
            .split(";")[0],
          { op: "read" },
        )
      ).me.id;
  };
  await socialFlow("google", true);
  const googleId = await socialFlow("google");
  assert.equal(googleId, await socialFlow("google"));
  assert.notEqual(googleId, await socialFlow("apple"));
  console.log(
    "Email, Telegram code, expiry, replay, simulated Google and Apple callbacks passed",
  );
  // Isolated fixture with two users, an assigned moderator and an unrelated account.
  const { person } = await import("./dist/core.js");
  const moderator = await tx((fixture) => {
    const left = Object.assign(person(fixture, "711"), {
      name: "A",
      sex: "m",
      base: Date.now() + 86400000,
      status: "approved",
    });
    const right = Object.assign(person(fixture, "712"), {
      name: "B",
      sex: "w",
      photo: "fixture",
      base: Date.now() + 86400000,
      status: "approved",
    });
    const moderator = Object.assign(person(fixture, "713"), { role: "mod" });
    fixture.threads.push({
      id: "pair",
      from: left.id,
      to: right.id,
      title: "Pair",
      ad: "demo",
      created: Date.now(),
      messages: [{ from: left.id, text: "Private", at: Date.now() }],
    });
    return moderator;
  });
  const poll = { op: "chatPoll", id: "pair", through: -1 };
  await call(713, poll, 400);
  await call(712, { ...poll, typing: true });
  assert.equal((await call(711, poll)).typing, true);
  await call(712, {
    op: "send",
    id: "pair",
    text: "Answer",
    replyTo: 0,
    nonce: "sent",
  });
  const now = await call(711, poll);
  assert.equal(now.typing, false);
  assert.equal(now.messages[1].replyTo, 0);
  assert.equal(
    (await call(711, { ...poll, version: now.version, count: 2 })).messages,
    undefined,
  );
  await call(711, { op: "reportChat", id: "pair", reason: "Help", message: 1 });
  const ticket = (await call(713, { op: "read" })).admin.reports[0];
  const review = { op: "reviewChat", id: ticket.id };
  await call(711, review, 403);
  const history = await call(713, review);
  assert.deepEqual(
    history.messages.map((m) => m.text),
    ["Private", "Answer"],
  );
  assert(!history.threads && !history.admin && !history.typing);
  assert.equal(
    (await call(711, poll)).messages.some((m) => m.seen),
    false,
  );
  await call(99, { op: "role", id: moderator.id, role: "support" });
  await call(713, review, 403);
  await call(99, { op: "resolve", id: ticket.id });
  await call(99, review, 400);
  console.log(
    "HTTP typing, read state, report-only access, demotion and resolution OK",
  );
  const log = {op:"activityPage",mode:"all"};
  await call(713,log,403);
  await call(711,log,403);
  channelStatus="left";
  const event={text:"/start ref_PRIVATE",message_id:75577,from:{id:789012,username:"SyntheticLog",first_name:"Demo"}};
  await send(789012,event);
  await send(789012,event);
  await send(789012,{...event,message_id:75578});
  channelStatus="member";
  const starts=await call(99,{...log,mode:"starts",q:"@syntheticlog"});
  assert.equal(starts.total,2);
  assert.equal(starts.people,1);
  assert.deepEqual(starts.items.map(i=>i.repeat),[true,false]);
  assert(!JSON.stringify(starts).includes("PRIVATE"));
  await call(711,{op:"read",screen:"open"});
  const events=await call(99,{...log,uid:"711"});
  assert(events.items.some(i=>i.action==="reportChat"));
  assert(events.items.some(i=>i.action==="open" && i.address));
  assert(!JSON.stringify(events).includes("Help"));
  assert(!JSON.stringify(await call(711,{op:"read"})).includes("127.0.0.1"));
  console.log("Private event log, start deduplication before subscription and IP visibility passed");
  process.exit(0);
} catch (e) {
  console.error(e);
  process.exit(1);
}
