"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { saveAnalyticsConnectionAction } from "@/app/admin/_actions/analytics";
import { FieldSelect, FieldSelectItem } from "@/components/shared/FieldSelect";
import { FormField, TextInput } from "@/components/shared/FormField";
import { SubmitButton } from "@/components/shared/SubmitButton";
import { Button, type ButtonProps } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { AnalyticsConnectionSummary } from "@/lib/analytics/types";

type Region = "us" | "eu" | "custom";

/** Connect (or edit) a project's PostHog connection. A blank key while editing keeps the stored one. */
export function AnalyticsConnectionDialog({
  projectId,
  summary,
  label,
  triggerVariant = "outline",
}: {
  projectId: string;
  summary: AnalyticsConnectionSummary | null;
  label?: string;
  triggerVariant?: ButtonProps["variant"];
}) {
  const router = useRouter();
  const editing = !!summary;
  const [open, setOpen] = useState(false);
  const [region, setRegion] = useState<Region>(summary?.region ?? "us");
  const [host, setHost] = useState(summary?.region === "custom" ? summary.host : "");
  const [projectRef, setProjectRef] = useState(summary?.posthogProjectId ?? "");
  const [apiKey, setApiKey] = useState("");
  const [state, setState] = useState<"idle" | "pending" | "success">("idle");
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [errorKey, setErrorKey] = useState(0);

  const keysUrl = `https://${region === "eu" ? "eu" : "us"}.posthog.com/settings/user-api-keys`;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("pending");
    setErrors({});
    const res = await saveAnalyticsConnectionAction(projectId, {
      region,
      customHost: region === "custom" ? host.trim() : undefined,
      posthogProjectId: projectRef.trim(),
      apiKey: apiKey.trim() || undefined,
    });
    if (!res.ok) {
      setState("idle");
      setErrors(res.fieldErrors ?? {});
      setErrorKey((k) => k + 1);
      if (!res.fieldErrors) toast.error(res.error);
      return;
    }
    setState("success");
    if (res.message) toast.success(res.message);
    setTimeout(() => {
      setState("idle");
      setOpen(false);
      setApiKey("");
      router.refresh();
    }, 400);
  }

  return (
    <>
      <Button size="sm" variant={triggerVariant} onClick={() => setOpen(true)}>
        {label ?? (editing ? "Edit" : "Connect PostHog")}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit PostHog connection" : "Connect PostHog"}</DialogTitle>
            <DialogDescription>
              Create a personal API key in PostHog (Settings → Personal API keys) with the Query: Read scope. Project tokens (phc_…) can&apos;t read data.{" "}
              <a href={keysUrl} target="_blank" rel="noopener noreferrer" className="text-white underline-offset-2 hover:underline">
                Open key settings
              </a>
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={submit} className="space-y-4">
            <FormField label="Region" htmlFor="ph-region" error={errors.region} errorKey={errorKey}>
              <FieldSelect id="ph-region" value={region} onValueChange={(v) => setRegion(v as Region)}>
                <FieldSelectItem value="us">US cloud</FieldSelectItem>
                <FieldSelectItem value="eu">EU cloud</FieldSelectItem>
                <FieldSelectItem value="custom">Self-hosted</FieldSelectItem>
              </FieldSelect>
            </FormField>
            {region === "custom" && (
              <FormField label="Host" htmlFor="ph-host" error={errors.customHost} errorKey={errorKey}>
                <TextInput
                  id="ph-host"
                  type="url"
                  inputMode="url"
                  autoComplete="off"
                  value={host}
                  onChange={(e) => setHost(e.target.value)}
                  placeholder="https://posthog.example.com"
                />
              </FormField>
            )}
            <FormField label="Project ID" htmlFor="ph-project" error={errors.posthogProjectId} errorKey={errorKey}>
              <TextInput
                id="ph-project"
                autoComplete="off"
                value={projectRef}
                onChange={(e) => setProjectRef(e.target.value)}
                placeholder="12345 or paste a PostHog project URL"
              />
            </FormField>
            <FormField
              label="Personal API key"
              htmlFor="ph-key"
              error={errors.apiKey}
              errorKey={errorKey}
              hint={editing ? `Leave blank to keep ${summary.apiKeyHint}` : undefined}
            >
              <TextInput
                id="ph-key"
                type="password"
                autoComplete="new-password"
                spellCheck={false}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="phx_…"
              />
            </FormField>
            <div className="flex justify-end gap-2 pt-1">
              <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <SubmitButton state={state} size="sm" pendingLabel="Verifying…" successLabel="Connected">
                {editing ? "Save" : "Connect"}
              </SubmitButton>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
