"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { dollarsToCents, fail, fromZodError, ok, runAction, type ActionResult } from "@/lib/actions";
import { requireAdmin } from "@/lib/auth/guards";
import { setRequestStatus } from "@/lib/dal/admin/dashboard";
import { db } from "@/lib/db";
import { requestStatus, settings } from "@/lib/db/schema";
import { sealPageSpeedKey } from "@/lib/analytics/secret";
import { audit } from "@/lib/services/audit";
import { getSettings } from "@/lib/services/settings";
import { verifyPageSpeedKey } from "@/lib/site-health/pagespeed-key";

const settingsSchema = z.object({
  businessName: z.string().trim().min(2).max(120),
  businessEmail: z.string().trim().email(),
  defaultRate: dollarsToCents.refine((v) => v !== undefined && v >= 0, "Enter a rate"),
  roundingMinutes: z.coerce.number().refine((v) => [0, 6, 15, 30].includes(v), "Pick a rounding option"),
  defaultTermsDays: z.coerce.number().int().min(0).max(120),
  longTimerAlertHours: z.coerce.number().int().min(1).max(24),
});

export async function updateSettingsAction(input: z.input<typeof settingsSchema>): Promise<ActionResult<undefined>> {
  return runAction(async () => {
    const { user } = await requireAdmin();
    const parsed = settingsSchema.safeParse(input);
    if (!parsed.success) return fromZodError(parsed.error);
    const before = await getSettings();
    const { defaultRate, ...rest } = parsed.data;
    await db
      .update(settings)
      .set({ ...rest, defaultRateCents: defaultRate! })
      .where(eq(settings.id, 1));
    if (before.defaultRateCents !== defaultRate || before.roundingMinutes !== rest.roundingMinutes) {
      await audit({
        actorUserId: user.id,
        action: "settings.billing_changed",
        entityType: "settings",
        metadata: {
          rate: [before.defaultRateCents, defaultRate],
          rounding: [before.roundingMinutes, rest.roundingMinutes],
        },
      });
    }
    revalidatePath("/admin", "layout");
    return ok(undefined, "Settings saved");
  });
}

export async function setRequestStatusAction(id: string, status: string): Promise<ActionResult<undefined>> {
  return runAction(async () => {
    const parsed = z.enum(requestStatus.enumValues).safeParse(status);
    if (!parsed.success || !z.string().uuid().safeParse(id).success) return fail("Invalid request.");
    await setRequestStatus(id, parsed.data);
    revalidatePath("/admin", "layout");
    return ok(undefined, "Request updated");
  });
}

export async function savePageSpeedKeyAction(input: { key: string }): Promise<ActionResult<undefined>> {
  return runAction(async () => {
    const { user } = await requireAdmin();
    const key = typeof input?.key === "string" ? input.key.trim() : "";
    if (!key) return fail("Please fix the highlighted fields.", { key: "Paste your API key" });
    if (/\s/.test(key) || key.length < 20 || key.length > 256) {
      return fail("Please fix the highlighted fields.", { key: "That doesn't look like an API key" });
    }
    const check = await verifyPageSpeedKey(key);
    if (check !== "ok") return fail("Please fix the highlighted fields.", { key: check.error });

    await getSettings();
    await db
      .update(settings)
      .set({
        pagespeedKeyCiphertext: sealPageSpeedKey(key),
        pagespeedKeyHint: `${key.slice(0, 4)}\u2026${key.slice(-4)}`,
        pagespeedKeyUpdatedAt: new Date(),
      })
      .where(eq(settings.id, 1));
    await audit({ actorUserId: user.id, action: "settings.pagespeed_key_saved", entityType: "settings", metadata: {} });
    revalidatePath("/admin/settings");
    return ok(undefined, "PageSpeed key saved");
  });
}

export async function removePageSpeedKeyAction(): Promise<ActionResult<undefined>> {
  return runAction(async () => {
    const { user } = await requireAdmin();
    await db
      .update(settings)
      .set({ pagespeedKeyCiphertext: null, pagespeedKeyHint: null, pagespeedKeyUpdatedAt: null })
      .where(eq(settings.id, 1));
    await audit({ actorUserId: user.id, action: "settings.pagespeed_key_removed", entityType: "settings", metadata: {} });
    revalidatePath("/admin/settings");
    return ok(undefined, "PageSpeed key removed");
  });
}
