import { createPublicKey, verify } from "node:crypto";

// Telegram's production key, not the test-environment key:
// https://core.telegram.org/bots/webapps#validating-data-for-third-party-use
const productionKey = createPublicKey({
  key: Buffer.from(
    "302a300506032b6570032100" +
      "e7bf03a2fa4602af4580703d88dda5bb59f32ed8b02a56c187fe7d34caed242d",
    "hex",
  ),
  format: "der",
  type: "spki",
});

export function verifyTelegramSignature(params, botId, key = productionKey) {
  const sig = params.get("signature") || "";
  if (!/^[1-9]\d*$/.test(botId) || !/^[A-Za-z0-9_-]{86}(?:==)?$/.test(sig))
    return false;
  const fields = new URLSearchParams(params);
  fields.delete("hash");
  fields.delete("signature");
  fields.sort();
  const data = [
    botId + ":WebAppData",
    ...Array.from(fields, ([name, value]) => name + "=" + value),
  ].join("\n");
  return verify(null, Buffer.from(data), key, Buffer.from(sig, "base64url"));
}

// Accept a single BotFather credential, including a copied assignment or message.
// Never guess between two credentials or log any part of the submitted value.
export function parseBotToken(value) {
  const clean = String(value ?? "")
    .replace(/[\u200B-\u200F\u2060\uFEFF]/g, "")
    .trim()
    .replace(/^BOT_TOKEN\s*=\s*/i, "");
  const compact = clean.replace(/[\s"'`“”‘’«»]/g, "");
  const single = /^(?:bot)?([1-9]\d{4,15}:[A-Za-z0-9_-]{30,64})$/i.exec(compact)?.[1];
  if (single) return single;
  const tokens = Array.from(
    clean.matchAll(
      /(?:^|[^A-Za-z0-9_-])(?:bot)?([1-9]\d{4,15}:[A-Za-z0-9_-]{30,64})(?![A-Za-z0-9_:-])/gi,
    ),
    (match) => match[1],
  );
  return tokens.length === 1 ? tokens[0] : undefined;
}
