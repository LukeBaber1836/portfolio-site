import "server-only";

import { env } from "@/lib/env";
import { createSecretBox } from "@/lib/analytics/secret-box";

let box: ReturnType<typeof createSecretBox> | undefined;
const getBox = () => (box ??= createSecretBox(env.NEON_AUTH_COOKIE_SECRET));

let psiBox: ReturnType<typeof createSecretBox> | undefined;
const getPsiBox = () => (psiBox ??= createSecretBox(env.NEON_AUTH_COOKIE_SECRET, "pagespeed-api-key/v1"));

export const sealSecret = (plaintext: string) => getBox().seal(plaintext);
/** Throws on tamper or wrong key. */
export const openSecret = (sealed: string) => getBox().open(sealed);

export const sealPageSpeedKey = (plaintext: string) => getPsiBox().seal(plaintext);
/** Throws on tamper or wrong key. */
export const openPageSpeedKey = (sealed: string) => getPsiBox().open(sealed);
