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
