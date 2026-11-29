import "server-only";

import { eq, getTableColumns } from "drizzle-orm";

import { db } from "@/lib/db";
import { settings } from "@/lib/db/schema";

// Encrypted API keys live on the settings row but are never part of what getSettings() returns,
// so the row can be passed to pages and client components without shipping secrets.
const { pagespeedKeyCiphertext: _secret, ...publicColumns } = getTableColumns(settings);
void _secret;

export type PublicSettings = Omit<typeof settings.$inferSelect, "pagespeedKeyCiphertext">;

async function ensureRow() {
  await db.insert(settings).values({ id: 1 }).onConflictDoNothing();
}

/** Singleton settings row (without secrets); created with defaults on first read. */
export async function getSettings(): Promise<PublicSettings> {
  const [row] = await db.select(publicColumns).from(settings).where(eq(settings.id, 1));
  if (row) return row;
  await ensureRow();
  return (await db.select(publicColumns).from(settings).where(eq(settings.id, 1)))[0]!;
}

/** Server-only: the sealed PageSpeed key, or null. Callers decrypt it themselves and never return it. */
export async function getSealedPageSpeedKey(): Promise<string | null> {
  const [row] = await db.select({ sealed: settings.pagespeedKeyCiphertext }).from(settings).where(eq(settings.id, 1));
  return row?.sealed ?? null;
}
