import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";

// Core of the API-key encryption, free of `server-only` and env so it can be unit tested.
// Format: v1:<iv>:<tag>:<ciphertext>, each base64url.

const SALT = "portfolio-site";
const DEFAULT_INFO = "posthog-api-key/v1";

export function createSecretBox(secret: string, info: string = DEFAULT_INFO) {
  const key = Buffer.from(hkdfSync("sha256", secret, SALT, info, 32));

  return {
    seal(plaintext: string): string {
      const iv = randomBytes(12);
      const cipher = createCipheriv("aes-256-gcm", key, iv);
      const body = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
      const tag = cipher.getAuthTag();
      return ["v1", iv.toString("base64url"), tag.toString("base64url"), body.toString("base64url")].join(":");
    },
    /** Throws when the payload is malformed, tampered with, or sealed with a different secret. */
    open(sealed: string): string {
      const [version, iv, tag, body, extra] = sealed.split(":");
      if (version !== "v1" || !iv || !tag || !body || extra !== undefined) throw new Error("Unrecognized secret format");
      const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(iv, "base64url"));
      decipher.setAuthTag(Buffer.from(tag, "base64url"));
      return Buffer.concat([decipher.update(Buffer.from(body, "base64url")), decipher.final()]).toString("utf8");
    },
  };
}
