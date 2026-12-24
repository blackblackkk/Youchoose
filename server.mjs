import { routeControl, checkCenter, startCenterRelay, checkReferralIsolation } from "./control.mjs";
import { forgetTech } from "./tech-refs.mjs";
import { activityPage, appAction, clientIP, expireIPs, recordEvent } from "./activity.mjs";
import http from "node:http";
import { landing } from "./dist/browser.js";
import pg from "pg";
import { createHmac, timingSafeEqual, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { normalizeMedia, savePhoto, dropPhoto } from "./media.mjs";
import { fileURLToPath } from "node:url";
import { storage, upgradeWomenPlan } from "./store.mjs";
import { parseBotToken, verifyTelegramSignature } from "./telegram-auth.mjs";
import {
  startBot,
  reminders,
  initializeEntryReminders,
  channelAccess,
  connectedBotName,
} from "./bot.mjs";
import {
  person,
  reviewChat,
  participantThread,
  ensurePaymentCode,
  upgradeBaseTariffs,
  run,
  snapshot,
  rights,
  order,
  settle,
  refund,
  staffAccess,
  previewStaffFeed,
} from "./dist/core.js";
// Use the same credential for Telegram requests, Mini App signatures and web login.
const telegramToken = parseBotToken(process.env.BOT_TOKEN);
if (telegramToken) {
  process.env.BOT_TOKEN = telegramToken;
} else {
  console.error(
    "You Found Telegram setup: invalid BOT_TOKEN format, replace it in Render",
  );
  process.env.BOT_TOKEN = "";
}
const { BOT_TOKEN, ADMIN_IDS, ORIGIN, DATABASE_URL, MERCHANT, PAY_KEY } =
  process.env;
const paymentReady =
  process.env.CHECKOUT_ENABLED === "true" && Boolean(MERCHANT && PAY_KEY);
const required = [
  ["ADMIN_IDS", /^\d+(,\d+)*$/.test(ADMIN_IDS || "")],
  ["ORIGIN", ORIGIN?.startsWith("https://")],
  ["DATABASE_URL", /^postgres(?:ql)?:\/\/[^/]/i.test(DATABASE_URL || "")],
];
const missing = required.filter(([, valid]) => !valid).map(([name]) => name);
if (missing.length) {
  console.error("Missing or invalid configuration: " + missing.join(", "));
  process.exit(1);
}
const { social, socialOptions } = await import("./social.mjs");
const { account, endAccount, credentials, telegramCode } =
  await import("./accounts.mjs");
const { browserReview } = await import("./browser-review.mjs");
const { login, logout, webUser, provider, cookie, sameOrigin } =
  await import("./web.mjs");
let client, tx, verifyReferral;
try {
  const database = new URL(DATABASE_URL);
  if (/^aws-\d+-[a-z0-9-]+\.pooler\.supabase\.com$/i.test(database.hostname)) {
    database.searchParams.delete("uselibpqcompat");
    database.searchParams.set("sslmode", "verify-full");
    database.searchParams.set(
      "sslrootcert",
      fileURLToPath(new URL("./certs/supabase-root-2021.crt", import.meta.url)),
    );
  }
  client = new pg.Client({
    connectionString: database.toString(),
    connectionTimeoutMillis: 10000,
  });
  await client.connect();
  tx = await storage(client);
  // A separate short-lived connection, never the application's shared client.
  verifyReferral = async () => {
    const probe = new pg.Client({
      connectionString: database.toString(),
      connectionTimeoutMillis: 6000,
      query_timeout: 6000,
    });
    probe.on("error", () => {});
    try {
      await probe.connect();
      const verified = await checkReferralIsolation(probe);
      console.info("Control Center referral isolation OK", JSON.stringify(verified));
    } catch {
      console.warn("Control Center referral isolation unavailable");
    } finally {
      await probe.end().catch(() => {});
    }
  };
} catch {
  // Connection errors can contain private host or account details.
  console.error(
    "PostgreSQL startup failed. Check DATABASE_URL, connectivity and schema permissions.",
  );
  process.exit(1);
}
client.on?.("error", () => {
  console.error("PostgreSQL connection lost; restarting required.");
  process.exit(1);
});
function check(ok, message = "Проверьте данные", status = 400) {
  if (!ok) throw Object.assign(Error(message), { status });
}
const hmac = (key, msg) => createHmac("sha256", key).update(msg).digest();
function auth(raw) {
  check(BOT_TOKEN, "Вход через Telegram временно недоступен", 503);
  check(
    raw,
    "Не получены данные для входа из Telegram. Отправьте боту /start и нажмите кнопку под ответом.",
    401,
  );
  const q = new URLSearchParams(raw);
  const keys = new Set();
  for (const [key, value] of q) {
    check(
      /^[a-z][a-z0-9_]*$/.test(key) && !keys.has(key) && !/[\r\n]/.test(value),
      "Неверные данные для входа из Telegram",
      401,
    );
    keys.add(key);
  }
  const supplied = q.get("hash") || "";
  const sig = /^[a-f0-9]{64}$/i.test(supplied)
    ? Buffer.from(supplied, "hex")
    : Buffer.alloc(0);
  q.delete("hash");
  q.sort();
  const hash = hmac(
    hmac("WebAppData", BOT_TOKEN),
    Array.from(q, ([k, v]) => k + "=" + v).join("\n"),
  );
  check(
    (sig.length === 32 && timingSafeEqual(hash, sig)) ||
      verifyTelegramSignature(q, BOT_TOKEN.split(":")[0]),
    "Не удалось подтвердить подпись Telegram. Откройте приложение кнопкой под ответом бота на /start.",
    401,
  );
  const age = Date.now() / 1000 - Number(q.get("auth_date"));
  check(
    age >= -60 && age < 3600,
    "Сеанс Telegram устарел. Закройте приложение и откройте его заново.",
    401,
  );
  const u = JSON.parse(q.get("user"));
  check(Number.isSafeInteger(u?.id) && u.id > 0, "Неверный аккаунт", 401);
  return u;
}
function owner(s, uid) {
  const u = person(s, uid);
  if (ADMIN_IDS.split(",").includes(uid)) u.role = "owner";
  else if (u.role === "owner") u.role = "user";
  return u;
}
const womenPlan = await tx((s) => {
  upgradeBaseTariffs(s.settings);
  const plan = upgradeWomenPlan(s);
  initializeEntryReminders(s);
  ADMIN_IDS.split(",").forEach((uid) => owner(s, uid));
  const used = new Set(s.users.map((p) => p.paymentCode));
  for (const p of s.users) {
    ensurePaymentCode(s, p, used);
    p.refCode ||= randomUUID();
    delete p.illustratedDemo;
  }
  return plan;
});
console.info("You Found women plan", JSON.stringify(womenPlan));
await expireIPs(tx);
setInterval(() => expireIPs(tx).catch(() => console.warn("IP expiry failed")), 3600000).unref();
const locks = new Map();
async function sync(o) {
  if (locks.has(o.id)) return locks.get(o.id);
  const job = (async () => {
    const r = o.invoice
      ? await provider("/info", { uuid: o.invoice })
      : await provider("", {
          order_id: o.id,
          currency: "USDT",
          amount: String(o.amount),
          accuracy_payment_percent: 0,
          url_success: ORIGIN + "/subscribe",
          url_return: ORIGIN + "/subscribe",
        });
    check(
      r.order_id === o.id &&
        r.uuid &&
        (!o.invoice || r.uuid === o.invoice) &&
        r.currency === "USDT" &&
        Number(r.amount) === o.amount,
      "Ошибка проверки счёта",
    );
    await tx((s) => {
      const p = s.orders.find((v) => v.id === o.id);
      if (!p) return;
      p.invoice = r.uuid;
      p.checked = Date.now();
      if (r.url && new URL(r.url).protocol === "https:") p.url = r.url;
      const status = r.status || r.payment_status;
      if (
        ["paid", "paid_over"].includes(status) &&
        r.payer_currency === "USDT" &&
        Number(r.payment_amount) >= p.amount
      )
        settle(s, p);
      else if (status === "refund_paid") refund(s, p);
      else if (!p.paid)
        p.status = ["cancel", "fail", "system_fail"].includes(status)
          ? "closed"
          : ["process", "check", "confirm_check", "pending", "new"].includes(
                status,
              )
            ? "pending"
            : "hold";
    });
  })().finally(() => locks.delete(o.id));
  locks.set(o.id, job);
  return job;
}
// Short-lived typing hints never enter the database, notifications or staff responses.
const typingUntil = new Map();
setInterval(() => {
  for (const [k, until] of typingUntil)
    if (until <= Date.now()) typingUntil.delete(k);
}, 10000).unref();
async function handle(uid, x, web, username, personId, telegramPersonId, req) {
  const event = appAction(x);
  const current = (s) => {
    if (!personId) {
      if (telegramPersonId)
        check(
          s.users.some((u) => u.id === telegramPersonId && u.uid === uid),
          "Войдите заново",
          401,
        );
      return owner(s, uid);
    }
    const p = s.users.find((p) => p.id === personId);
    check(
      p && p.uid === uid && p.role === "user" && !p.banned,
      "Войдите заново",
      401,
    );
    return p;
  };
  if (x.op === "previewStaffFeed") {
    return tx((s) => {
      const saved = s.users.find((u) => u.uid === uid);
      // Resolve ownership exactly as normal requests do, but don't update the stored account.
      const actor = saved && {
        ...saved,
        role: ADMIN_IDS.split(",").includes(uid)
          ? "owner"
          : saved.role === "owner"
            ? "user"
            : saved.role,
      };
      check(staffAccess(actor), "Нет доступа", 403);
      return { ads: previewStaffFeed(s, actor, x.sex) };
    });
  }
  if (x.op === "quote") {
    check(web, "Недоступно", 403);
    return tx((s) => {
      const copy = structuredClone(s),
        o = order(copy, current(copy), x);
      return { amount: o.amount, days: o.days };
    });
  }
  if (x.op === "invoice") {
    check(web, "Оплата недоступна", 403);
    const o = await tx((s) => {
      const u = current(s),
        o = order(s, u, x);
      check(
        o.amount === x.expected && o.days === x.days,
        "Тариф изменился. Проверьте сумму заново",
      );
      check(o.paid || paymentReady, "Приём оплаты не настроен");
      return o;
    });
    if (!o.paid) await sync(o);
    x = { op: "read" };
  }
  if (x.op === "checkPayment") {
    check(web, "Недоступно", 403);
    const list = await tx((s) => {
      const u = current(s);
      check(
        u.status === "approved" && !u.banned,
        "Оплата доступна после одобрения анкеты",
        403,
      );
      return s.orders
        .filter(
          (o) =>
            o.uid === uid &&
            o.invoice &&
            ["pending", "hold"].includes(o.status) &&
            Date.now() - (o.checked || 0) >= 15000,
        )
        .slice(0, 3);
    });
    for (const o of list) await sync(o);
    x = { op: "read" };
  }
  if (["webChallenge", "webVideo"].includes(x.op)) {
    check(web, "Нет доступа", 403);
    return browserReview(tx, uid, x);
  }
  // Submissions must go through a validated review path.
  check(
    !["profile", "challenge", "saveDraft"].includes(x.op),
    "Обновите приложение и заполните анкету заново",
  );
  let uploaded;
  if (x.op === "uploadPhoto") {
    await tx((s) => {
      const u = current(s);
      check(
        !u.banned &&
          (staffAccess(u) || (u.sex === "m" && u.status === "approved")),
        "Для смены фото пройдите проверку в боте",
        403,
      );
    });
    check(
      typeof x.image === "string" &&
        x.image.length < 3000000 &&
        /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(x.image),
      "Загрузите фотографию",
    );
    uploaded = await normalizeMedia(
      Buffer.from(x.image.split(",")[1], "base64"),
    );
  }
  return tx(async (s, db) => {
    const u = current(s);
    // A cached web session may still have the applicant's previous handle.
    if (!web) {
      if (username) u.username = username;
      else delete u.username;
    }
    check(!u.banned, "Доступ приостановлен", 403);
    if (x.op === "activityPage") {
      check(staffAccess(u), "Нет доступа", 403);
      return activityPage(db, s, u, x);
    }
    if (x.op === "reviewChat") {
      check(rights(u).review, "Нет доступа", 403);
      return reviewChat(s, u, x);
    }
    if (x.op === "chatPoll") {
      const { t, peer } = participantThread(s, u, x.id);
      if (x.through != null)
        run(s, u, { op: "seen", id: t.id, through: x.through }, web);
      const now = Date.now();
      if (!u.last || now - u.last > 60000) u.last = now;
      const key = t.id + ":" + u.id;
      if (
        x.typing === true &&
        (u.id === t.to || t.messages.some((m) => m.from === t.to))
      )
        typingUntil.set(key, now + 4200);
      else typingUntil.delete(key);
      const version = t.version || 0;
      return {
        version,
        online: peer.last > now - 300000,
        typing: typingUntil.get(t.id + ":" + peer.id) > now,
        messages:
          version === x.version && t.messages.length === x.count
            ? undefined
            : t.messages,
      };
    }
    if (x.op === "photos") {
      check(
        Array.isArray(x.keys) &&
          x.keys.length <= 12 &&
          x.keys.every((k) => typeof k === "string" && k.length === 36),
      );
      const view = snapshot(s, u, web);
      const keys = new Set([
        u.photo,
        ...view.ads.map((a) => a.author.photo),
        ...view.threads.map((t) => t.peer.photo),
      ]);
      const people = s.users.filter(
        (p) =>
          p.photo &&
          x.keys.includes(p.photo) &&
          (keys.has(p.photo) ||
            staffAccess(u) ||
            (rights(u).review && p.status === "pending")),
      );
      if (!people.length) return {};
      const rows = (
        await db.query(
          "SELECT id,image FROM portraits WHERE id=ANY($1::text[])",
          [people.map((p) => p.id)],
        )
      ).rows;
      return Object.fromEntries(
        rows.map((row) => [
          people.find((p) => p.id === row.id).photo,
          row.image,
        ]),
      );
    }
    if (x.op === "uploadPhoto" || x.op === "removePhoto") {
      check(
        staffAccess(u) || (u.sex === "m" && u.status === "approved"),
        "Для смены фото пройдите проверку в боте",
        403,
      );
      if (uploaded) await savePhoto(db, u, uploaded);
      else await dropPhoto(db, u);
      x = { op: "read" };
    }
    if (x.op === "video") {
      const p = s.users.find((p) => p.id === x.id);
      check(
        rights(u).review && p && p !== u && p.status === "pending",
        "Нет доступа",
        403,
      );
      return (
        (await db.query("SELECT video FROM recordings WHERE id=$1", [p.id]))
          .rows[0] || {}
      );
    }
    if (x.op === "verify" && x.accept === true) {
      const p = s.users.find((p) => p.id === x.id);
      check(
        rights(u).review &&
          p &&
          p !== u &&
          p.status === "pending" &&
          p.revision === x.revision,
        "Заявка недоступна или уже обработана",
        403,
      );
      check(
        p.sex === "w" && p.photo,
        "Нужны фотография и видео. Отклоните старую заявку и попросите пройти регистрацию заново.",
      );
      const result = await db.query(
        "SELECT 1 FROM recordings JOIN portraits USING (id) WHERE id=$1",
        [p.id],
      );
      check(
        result.rows.length === 1,
        "Видео не найдено. Попросите записать его заново.",
      );
    }
    const target = x.op === "delete" ? u : s.users.find((p) => p.id === x.id);
    const replaceLegacy =
      x.op === "register" && u.status === "pending" && !u.photo;
    const duplicate = x.op === "send" && x.nonce &&
      s.threads.find(t => t.id === x.id)?.messages.some(m => m.from === u.id && m.nonce === x.nonce);
    const repeatedPayment = x.op === "paymentOpened" && (u.accessRequestedAt || u.managerRequest);
    run(s, u, x, web);
    if (event && !duplicate && !repeatedPayment)
      await recordEvent(db, u.uid, web ? "web" : "mini", event, {ip:event === "open" ? clientIP(req) : null});
    if (x.op === "send") typingUntil.delete(x.id + ":" + u.id);
    if (replaceLegacy)
      await db.query("DELETE FROM recordings WHERE id=$1", [u.id]);
    if (
      target &&
      (["erase", "delete"].includes(x.op) || (x.op === "verify" && !x.accept))
    )
      await dropPhoto(db, target);
    if (["verify", "erase", "recheck", "delete"].includes(x.op))
      await db.query("DELETE FROM recordings WHERE id=$1", [
        x.op === "delete" ? u.id : x.id,
      ]);
    if (["delete", "erase"].includes(x.op) && target) {
      await forgetTech(db, target.uid);
      await db.query("DELETE FROM yf_events WHERE uid=$1", [target.uid]);
      await db.query("DELETE FROM yf_accounts WHERE person_id=$1", [target.id]);
      await db.query("DELETE FROM yf_telegram_sessions WHERE person_id=$1", [target.id]);
    }
    if (x.op === "delete") return { deleted: true };
    const view = snapshot(s, u, web);
    if (view.billing) view.billing.paymentReady = paymentReady;
    return view;
  });
}
const assets = new Map(
  [
    "app.js",
    "chat.js",
    "timeline.js",
    "lens.webp",
    "browser.js",
    "core.js",
    "guide.js",
    "places.js",
    "suggest.js",
    "avatar.js",
    "showcase.js",
    "style.css",
    "youfound.svg",
    "youfound-icon.svg",
    "apple-touch-icon.png",
    "youfound-avatar.jpg",
    "youfound.jpg",
    "feed-heart.webp",
    "Manrope_400Regular.woff",
    "Manrope_700Bold.woff",
    "PlayfairDisplay_400Regular.woff",
    "playfair-display-OFL.txt",
    "manrope-OFL.txt",
  ].map((n) => ["/" + n, readFileSync("dist/" + n)]),
);
const cities = readFileSync("dist/cities.txt.gz");
const html = readFileSync("dist/index.html", "utf8");
// Include the ad headline, description and logo in the initial response for crawlers and slow connections.
const campaign = landing({
  providers: socialOptions,
  tr: (ru) => ru,
  b: (label, action, id = "", cls = "") =>
    `<button type="button" class="${cls}" data-act="${action}">${label}</button>`,
  picker: "",
});
const publicHtml = html
  .replace(
    "<body><header></header>",
    '<body class="entry campaign"><header>' + campaign.header + "</header>",
  )
  .replace(/<main>.*?<\/main>/, "<main>" + campaign.main + "</main>")
  .replace(
    "<title>",
    '<meta property="og:image" content="' +
      new URL("/lens.webp", ORIGIN).href +
      '"><link rel="preload" href="/lens.webp" as="image"><title>',
  );
http
  .createServer(async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "no-referrer");
    try {
      const url = new URL(req.url, ORIGIN),
        path = url.pathname;
      if (path === "/internal/yf-center" || path.startsWith("/r/"))
        return await routeControl(req, res, tx, path, connectedBotName);
      if (req.method === "GET") {
        if (path === "/healthz") {
          res.setHeader("Content-Type", "application/json");
          try {
            await client.query({ text: "SELECT 1", query_timeout: 3000 });
            return res.end(JSON.stringify({ ok: true }));
          } catch {
            res.statusCode = 503;
            return res.end(JSON.stringify({ ok: false }));
          }
        }
        if (/^\/auth\/(google|apple)(\/callback)?$/.test(path))
          return await social(req, res, url, tx);
        if (["/login", "/callback"].includes(path))
          return await login(req, res, url, tx);
        if (path === "/cities.txt") {
          res.setHeader("Content-Type", "text/plain; charset=utf-8");
          res.setHeader("Cache-Control", "public, max-age=86400");
          res.setHeader("Content-Encoding", "gzip");
          return res.end(cities);
        }
        if (assets.has(path)) {
          res.setHeader(
            "Content-Type",
            path.endsWith(".js")
              ? "text/javascript"
              : path.endsWith(".css")
                ? "text/css"
                : path.endsWith(".woff")
                  ? "font/woff"
                  : path.endsWith(".txt")
                    ? "text/plain"
                    : path.endsWith(".svg")
                      ? "image/svg+xml"
                      : path.endsWith(".webp")
                        ? "image/webp"
                        : path.endsWith(".png") ? "image/png" : "image/jpeg",
          );
          return res.end(assets.get(path));
        }
        if (path === "/demo") {
          res.setHeader("X-Frame-Options", "DENY");
          res.setHeader("X-Robots-Tag", "noindex, nofollow");
          res.setHeader("Content-Type", "text/html; charset=utf-8");
          return res.end(html);
        }
        if (["/", "/mini", "/admin", "/subscribe"].includes(path)) {
          if (path !== "/mini") res.setHeader("X-Frame-Options", "DENY");
          res.setHeader("Content-Type", "text/html; charset=utf-8");
          const guest =
            path !== "/mini" && !cookie(req, "sid") && !cookie(req, "browser");
          return res.end(
            (guest ? publicHtml : html)
              .replace(
                'data-mode="demo"',
                'data-mode="' +
                  (path === "/mini" ? "mini" : "web") +
                  '"' +
                  ' data-bot="' +
                  connectedBotName +
                  '"' +
                  ' data-social="' +
                  socialOptions +
                  '"' +
                  (guest ? ' data-guest="true"' : "") +
                  (path !== "/mini" &&
                  (!BOT_TOKEN || !process.env.TG_CLIENT_SECRET)
                    ? ' data-web-login="off"'
                    : ""),
              )
              .replace(
                "<!--home-icon-->",
                path === "/mini" ? "" :
                  '<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">',
              )
              .replace(
                "<!--telegram-->",
                path === "/mini"
                  ? '<script src="https://telegram.org/js/telegram-web-app.js"></script>'
                  : "",
              ),
          );
        }
      }
      check(
        req.method === "POST" &&
          ["/api", "/web/api", "/web/account"].includes(path),
        "Нет страницы",
        404,
      );
      const signing = path === "/web/account",
        web = path === "/web/api";
      if (signing) sameOrigin(req);
      const u = signing
        ? null
        : web
          ? cookie(req, "browser")
            ? await account(req, tx)
            : await webUser(req, tx)
          : auth(req.headers.authorization);
      let size = 0,
        chunks = [];
      for await (const b of req) {
        size += b.length;
        check(size < (signing ? 4096 : 12000000), "Видео слишком большое");
        chunks.push(b);
      }
      const x = JSON.parse(Buffer.concat(chunks).toString());
      check(x && typeof x.op === "string", "Выберите действие");
      if (signing) {
        res.setHeader("Content-Type", "application/json");
        if (x.op === "telegramCode")
          return res.end(JSON.stringify(await telegramCode(req, res, tx, x)));
        return res.end(JSON.stringify(await credentials(req, res, tx, x)));
      }
      if (web && x.op === "logout") {
        await endAccount(req, res, tx);
        return await logout(req, res, tx);
      }
      res.setHeader("Content-Type", "application/json");
      if (!web) {
        const state = await channelAccess(
          u.id,
          ["activity", "seen", "photos", "chatPoll", "reviewChat"].includes(
            x.op,
          ),
        );
        if (state !== "member") {
          res.statusCode = state === "required" ? 403 : 503;
          return res.end(
            JSON.stringify({
              channel: state,
              error:
                state === "required"
                  ? "Подпишитесь на канал You Found"
                  : "Проверка подписки временно недоступна",
            }),
          );
        }
      }
      if (!web && ["webSetup", "webConnect"].includes(x.op)) {
        try {
          return res.end(
            JSON.stringify(await credentials(req, res, tx, x, String(u.id))),
          );
        } catch (error) {
          if (![400, 401, 403, 409, 429].includes(error.status)) throw error;
          res.statusCode = error.status;
          return res.end(
            JSON.stringify({ credentialError: true, error: error.message }),
          );
        }
      }
      if (u.personId)
        check(
          !["role", "grant", "verify", "moderate", "erase", "direct"].includes(
            x.op,
          ),
          "Нет доступа",
          403,
        );
      res.end(
        JSON.stringify(
          await handle(String(u.id), x, web, u.username, u.personId, u.telegramPersonId, req),
        ),
      );
    } catch (e) {
      res.statusCode = e.status || 400;
      res.end(
        JSON.stringify({
          error: /^[А-Яа-яЁё]/.test(e.message)
            ? e.message
            : "Запрос не выполнен. Проверьте подключение и настройки.",
        }),
      );
    }
  })
  .listen(Number(process.env.PORT || 3000), process.env.HOST || "127.0.0.1");
if (process.env.YF_CENTER_URL && process.env.YF_CENTER_KEY) {
  checkCenter().catch(() => console.warn("Control Center handshake unavailable"));
  startCenterRelay(tx);
  setTimeout(() => verifyReferral().catch(() => {}), 12500).unref();
}
if (BOT_TOKEN && process.env.BOT_ENABLED !== "false")
  startBot(tx).catch(() => console.warn("Check bot token or webhook"));
setInterval(async () => {
  try {
    const list = await tx((s) => {
      reminders(s);
      return s.orders.filter(
        (o) =>
          MERCHANT &&
          PAY_KEY &&
          o.amount &&
          (["new", "pending", "hold"].includes(o.status) ||
            (o.status === "paid" && Date.now() - o.checked > 3600000)),
      );
    });
    for (const o of list)
      await sync(o).catch(() => console.warn("Payment sync failed"));
  } catch {
    console.warn("Background sync failed");
  }
}, 30000);
