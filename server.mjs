import http from "node:http";
import pg from "pg";
import {
  createHmac,
  timingSafeEqual,
  randomInt,
  randomUUID,
} from "node:crypto";
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import { storage } from "./store.mjs";
import { verifyTelegramSignature } from "./telegram-auth.mjs";
import { startBot, reminders, channelAccess } from "./bot.mjs";
import { person, run, snapshot, rights, order, settle, refund, staffAccess, previewStaffFeed } from "./dist/core.js";
const { BOT_TOKEN, ADMIN_IDS, ORIGIN, DATABASE_URL, MERCHANT, PAY_KEY } =
  process.env;
const paymentReady = process.env.CHECKOUT_ENABLED === "true" && Boolean(MERCHANT && PAY_KEY);
const required = [
  ["BOT_TOKEN", Boolean(BOT_TOKEN)],
  ["ADMIN_IDS", /^\d+(,\d+)*$/.test(ADMIN_IDS || "")],
  ["ORIGIN", ORIGIN?.startsWith("https://")],
  ["DATABASE_URL", /^postgres(?:ql)?:\/\/[^/]/i.test(DATABASE_URL || "")],
];
const missing = required.filter(([, valid]) => !valid).map(([name]) => name);
if (missing.length) {
  console.error("Missing or invalid configuration: " + missing.join(", "));
  process.exit(1);
}
const { login, logout, webUser, provider } = await import("./web.mjs");
let client, tx;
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
await tx((s) => ADMIN_IDS.split(",").forEach((uid) => owner(s, uid)));
async function validateVideo(video) {
  // MediaRecorder headers vary across WebViews. Never persist the supplied MIME type.
  const header =
    typeof video === "string" && /^data:[^\r\n]{0,512}?;base64,/i.exec(video);
  check(header, "Не удалось прочитать запись. Запишите видео ещё раз");
  const payload = video.slice(header[0].length);
  check(!/[^a-zA-Z0-9+/=]/.test(payload), "Запись повреждена");
  const bytes = Buffer.from(payload, "base64");
  check(
    bytes.length >= 12 && bytes.toString("base64") === payload,
    "Запись повреждена",
  );
  const type =
    bytes.readUInt32BE(0) === 0x1a45dfa3
      ? "webm"
      : bytes.toString("latin1", 4, 8) === "ftyp"
        ? "mp4"
        : null;
  check(type, "Формат записи не поддерживается. Используйте MP4 или WebM");
  const dir = mkdtempSync("/tmp/yc-");
  try {
    writeFileSync(dir + "/clip", bytes);
    const { stdout } = await promisify(execFile)(
      "ffprobe",
      [
        "-v",
        "error",
        "-protocol_whitelist",
        "file",
        "-format_whitelist",
        "mov,matroska,webm",
        "-select_streams",
        "v:0",
        "-show_entries",
        "packet=pts_time",
        "-of",
        "csv=p=0",
        dir + "/clip",
      ],
      { timeout: 8000 },
    );
    const frames = stdout
      .trim()
      .split("\n")
      .map(parseFloat)
      .filter(Number.isFinite);
    const duration = Math.max(...frames) - Math.min(...frames);
    check(
      frames.length >= 20 && duration >= 4.3 && duration <= 6.5,
      "Нужно пятисекундное видео",
    );
    return `data:video/${type};base64,${payload}`;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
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
      else if (status === "refund_paid")
        refund(s, p);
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
async function handle(uid, x, web, username) {
  if (x.op === "previewStaffFeed") {
    return tx((s) => {
      const saved = s.users.find((u) => u.uid === uid);
      // Resolve ownership exactly as normal requests do, but don't update the stored account.
      const actor = saved && {
        ...saved,
        role: ADMIN_IDS.split(",").includes(uid) ? "owner" :
          saved.role === "owner" ? "user" : saved.role,
      };
      check(staffAccess(actor), "Нет доступа", 403);
      return { ads: previewStaffFeed(s, actor, x.sex) };
    });
  }
  if (x.op === "quote") {
    check(web, "Недоступно", 403);
    return tx((s) => {
      const copy = structuredClone(s),
        o = order(copy, owner(copy, uid), x);
      return { amount: o.amount, days: o.days };
    });
  }
  if (x.op === "invoice") {
    check(web, "Оплата недоступна", 403);
    const o = await tx((s) => {
      const u = owner(s, uid),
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
      const u = owner(s, uid);
      check(u.status === "approved" && !u.banned, "Оплата доступна после одобрения анкеты", 403);
      return s.orders.filter((o) => o.uid === uid && o.invoice && ["pending", "hold"].includes(o.status) && Date.now() - (o.checked || 0) >= 15000).slice(0, 3);
    });
    for (const o of list) await sync(o);
    x = { op: "read" };
  }
  if (x.op === "profile") {
    await tx((s) =>
      check(
        owner(s, uid).challenge?.token === x.token && !!x.token,
        "Обновите задание",
      ),
    );
    x.video = await validateVideo(x.video);
  }
  return tx(async (s, db) => {
    const u = owner(s, uid);
    u.username = username || "";
    check(!u.banned, "Доступ приостановлен", 403);
    if (x.op === "challenge") {
      check(u.draft && u.status !== "pending", "Сначала заполните анкету");
      const task =
        [
          "Поверните голову вправо",
          "Поверните голову влево",
          "Поднимите два пальца рядом с лицом",
          "Коснитесь подбородка",
        ][randomInt(4)] + " и моргните";
      u.challenge = { task, token: randomUUID(), at: Date.now() };
      return u.challenge;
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
    if (x.op === "profile") {
      const c = u.challenge;
      check(
        c &&
          c.token === x.token &&
          Date.now() - c.at >= 4500 &&
          Date.now() - c.at < 300000,
        "Запишите новое видео",
      );
      x.task = c.task;
      delete u.challenge;
      await db.query(
        "INSERT INTO recordings VALUES($1,$2) ON CONFLICT(id) DO UPDATE SET video=excluded.video",
        [u.id, x.video],
      );
    }
    if (x.op === "verify" && x.accept === true) {
      const p = s.users.find((p) => p.id === x.id);
      check(
        rights(u).review && p && p !== u && p.status === "pending" &&
          p.revision === x.revision,
        "Заявка недоступна или уже обработана",
        403,
      );
      const result = await db.query("SELECT 1 FROM recordings WHERE id=$1", [p.id]);
      check(result.rows.length === 1, "Видео не найдено. Попросите записать его заново.");
    }
    run(s, u, x, web);
    if (["verify", "erase", "recheck", "delete"].includes(x.op))
      await db.query("DELETE FROM recordings WHERE id=$1", [
        x.op === "delete" ? u.id : x.id,
      ]);
    if (x.op === "delete") return { deleted: true };
    const view = snapshot(s, u, web);
    if (view.billing) view.billing.paymentReady = paymentReady;
    return view;
  });
}
const assets = new Map(
  [
    "app.js",
    "core.js",
    "avatar.js",
    "showcase.js",
    "style.css",
    "youchoose.jpg",
    "feed-heart.webp",
    "Manrope_400Regular.woff",
    "Manrope_700Bold.woff",
    "PlayfairDisplay_400Regular.woff",
    "playfair-display-OFL.txt",
    "manrope-OFL.txt",
  ].map((n) => ["/" + n, readFileSync("dist/" + n)]),
);
const html = readFileSync("dist/index.html", "utf8");
http
  .createServer(async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "no-referrer");
    try {
      const url = new URL(req.url, ORIGIN),
        path = url.pathname;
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
        if (["/login", "/callback"].includes(path))
          return await login(req, res, url);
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
                    : path.endsWith(".webp")
                      ? "image/webp"
                      : "image/jpeg",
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
          return res.end(
            html
              .replace(
                'data-mode="demo"',
                'data-mode="' + (path === "/mini" ? "mini" : "web") + '"' +
                  (path === "/subscribe" && !process.env.TG_CLIENT_SECRET ? ' data-web-login="off"' : ''),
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
        req.method === "POST" && ["/api", "/web/api"].includes(path),
        "Нет страницы",
        404,
      );
      const web = path === "/web/api",
        u = web ? webUser(req) : auth(req.headers.authorization);
      let size = 0,
        chunks = [];
      for await (const b of req) {
        size += b.length;
        check(size < 12000000, "Видео слишком большое");
        chunks.push(b);
      }
      const x = JSON.parse(Buffer.concat(chunks).toString());
      if (web && x.op === "logout") return logout(req, res);
      res.setHeader("Content-Type", "application/json");
      if (!web) {
        const state = await channelAccess(u.id, ["activity", "seen"].includes(x.op));
        if (state !== "member") {
          res.statusCode = state === "required" ? 403 : 503;
          return res.end(JSON.stringify({
            channel: state,
            error: state === "required" ? "Подпишитесь на канал YouChoose" : "Проверка подписки временно недоступна",
          }));
        }
      }
      res.end(JSON.stringify(await handle(String(u.id), x, web, u.username)));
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
if (process.env.BOT_ENABLED !== "false")
  startBot(tx).catch(() => console.warn("Check bot token or webhook"));
setInterval(async () => {
  try {
    const list = await tx((s) => {
      reminders(s);
      return s.orders.filter(
        (o) =>
          MERCHANT && PAY_KEY && o.amount &&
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
