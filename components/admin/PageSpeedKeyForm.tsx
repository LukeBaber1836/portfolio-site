"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { toast } from "sonner";

import { removePageSpeedKeyAction, savePageSpeedKeyAction } from "@/app/admin/_actions/settings";
import { ActionButton } from "@/components/shared/ActionButton";
import { FormField, TextInput } from "@/components/shared/FormField";
import { SubmitButton } from "@/components/shared/SubmitButton";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/badge";
import { formatAgo } from "@/lib/analytics/format";

export type PageSpeedKeyStatusView =
  | { source: "settings"; hint: string; updatedAt: string }
  | { source: "env" }
  | { source: "none" }
  | { source: "unreadable" };

const BADGE = {
  settings: { tone: "success", label: "Saved" },
  env: { tone: "success", label: "From environment" },
  none: { tone: "neutral", label: "Not set" },
  unreadable: { tone: "danger", label: "Re-enter key" },
} as const;

/** Masked API-key row: the stored key never reaches the client, only its source and last 4 characters. */
export function PageSpeedKeyForm({ status }: { status: PageSpeedKeyStatusView }) {
  const router = useRouter();
  const id = useId();
  const [replacing, setReplacing] = useState(false);
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [errorKey, setErrorKey] = useState(0);
  const [pending, setPending] = useState(false);

  const saved = status.source === "settings";
  const showInput = !saved || replacing;
  const badge = BADGE[status.source];

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    const res = await savePageSpeedKeyAction({ key: value });
    setPending(false);
    if (!res.ok) {
      setError(res.fieldErrors?.key ?? res.error);
      setErrorKey((k) => k + 1);
      if (!res.fieldErrors?.key) toast.error(res.error);
      return;
    }
    setError(null);
    setValue("");
    setReplacing(false);
    if (res.message) toast.success(res.message);
    router.refresh();
  }

  return (
    <div className="overflow-hidden rounded-lg border border-line bg-surface">
      <div className="space-y-4 px-4 py-3">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[13px] text-white">Google PageSpeed Insights</p>
            <p className="text-xs text-fg-3">Daily Lighthouse speed scores for client sites.</p>
          </div>
          <StatusBadge tone={badge.tone} label={badge.label} />
        </div>

        {status.source === "settings" && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-fg-3">
              <span className="font-mono text-fg-2">{status.hint}</span>
              <span className="mx-1.5">·</span>
              <span suppressHydrationWarning>Updated {formatAgo(status.updatedAt)}</span>
            </p>
            <div className="flex items-center gap-2">
              {!replacing && (
                <Button type="button" variant="outline" size="sm" onClick={() => setReplacing(true)}>
                  Replace
                </Button>
              )}
              <ActionButton
                variant="ghost"
                size="sm"
                className="text-fg-3 hover:bg-danger/10 hover:text-danger"
                action={removePageSpeedKeyAction}
                confirm={{
                  title: "Remove PageSpeed key?",
                  description: "Speed checks fall back to the environment variable, or run without a key if none is set.",
                  confirmLabel: "Remove",
                  destructive: true,
                }}
              >
                Remove
              </ActionButton>
            </div>
          </div>
        )}

        {showInput && (
          <form onSubmit={submit} className="space-y-3">
            <FormField label={saved ? "New API key" : "API key"} htmlFor={id} error={error} errorKey={errorKey}>
              <TextInput
                id={id}
                name="pagespeed-key"
                type="password"
                autoComplete="off"
                spellCheck={false}
                placeholder="AIza…"
                value={value}
                onChange={(e) => setValue(e.target.value)}
              />
            </FormField>
            <div className="flex items-center gap-2">
              <SubmitButton state={pending ? "pending" : "idle"} pendingLabel="Verifying…" className="min-w-0" disabled={!value.trim()}>
                Save
              </SubmitButton>
              {replacing && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setReplacing(false);
                    setValue("");
                    setError(null);
                  }}
                >
                  Cancel
                </Button>
              )}
            </div>
            {status.source === "env" && <p className="text-xs text-fg-3">Saving a key here overrides the environment variable.</p>}
            <p className="text-xs leading-5 text-fg-3">
              In Google Cloud:{" "}
              <a
                href="https://console.cloud.google.com/apis/library/pagespeedonline.googleapis.com"
                target="_blank"
                rel="noreferrer"
                className="text-fg-2 underline underline-offset-2 transition-colors hover:text-white"
              >
                enable the PageSpeed Insights API
              </a>
              , then Credentials → Create API key. Restrict it to that API.
            </p>
          </form>
        )}
      </div>
      <p className="border-t border-line px-4 py-2.5 text-xs text-fg-3">PostHog keys are set per site on each project&apos;s page.</p>
    </div>
  );
}
