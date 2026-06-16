import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from "crypto";

// AES-256-GCM encryption for sensitive consumer fields (driver's license,
// insurance policy number). The PRD requires these to be stored encrypted.
// The key is derived from AUTH_SECRET; rotate AUTH_SECRET => rotate the key.
const KEY = scryptSync(
  process.env.AUTH_SECRET ?? "lakepass-dev-secret-change-in-production",
  "lakepass-field-encryption",
  32
);

/** Returns "" for empty input. Output format: base64(iv).base64(tag).base64(ct) */
export function encryptField(plain: string): string {
  if (!plain) return "";
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", KEY, iv);
  const ct = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("base64")}.${tag.toString("base64")}.${ct.toString("base64")}`;
}

export function decryptField(stored: string): string {
  if (!stored) return "";
  try {
    const [ivB64, tagB64, ctB64] = stored.split(".");
    const decipher = createDecipheriv(
      "aes-256-gcm",
      KEY,
      Buffer.from(ivB64, "base64")
    );
    decipher.setAuthTag(Buffer.from(tagB64, "base64"));
    return (
      decipher.update(Buffer.from(ctB64, "base64")).toString("utf8") +
      decipher.final("utf8")
    );
  } catch {
    return "";
  }
}

/** For display: show only the last `keep` chars, mask the rest. */
export function maskTail(value: string, keep = 4): string {
  if (!value) return "";
  if (value.length <= keep) return "•".repeat(value.length);
  return "•".repeat(Math.min(8, value.length - keep)) + value.slice(-keep);
}
