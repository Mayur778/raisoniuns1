import { randomBytes, createHash } from "crypto";

// The raw token goes only into the email. The database stores the SHA-256 hash.
export function generateToken() {
  const raw = randomBytes(32).toString("base64url");
  return { raw, hash: hashToken(raw) };
}

export function hashToken(raw: string) {
  return createHash("sha256").update(raw.trim()).digest("hex");
}

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}
