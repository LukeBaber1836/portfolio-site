"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Send } from "lucide-react";
import { toast } from "sonner";

import { FormField, TextInput } from "@/components/shared/FormField";
import { SubmitButton } from "@/components/shared/SubmitButton";
import type { ActionResult } from "@/lib/actions";

export type ReferenceFormInput = { url: string; title: string; note: string };

/** Link-or-note form used by both the admin (send to client) and the portal (client adds their own). */
export function ReferenceForm({
  submit,
  onDone,
  notePlaceholder = "Why I'm sending this…",
  submitLabel = "Send reference",
  pendingLabel = "Sending…",
  successLabel = "Sent",
}: {
  submit: (input: ReferenceFormInput) => Promise<ActionResult<undefined>>;
  onDone?: () => void;
  notePlaceholder?: string;
  submitLabel?: string;
  pendingLabel?: string;
  successLabel?: string;
}) {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [state, setState] = useState<"idle" | "pending" | "success">("idle");
  const [error, setError] = useState<string | null>(null);
  const [errorKey, setErrorKey] = useState(0);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setState("pending");
    setError(null);
    const res = await submit({ url, title, note });
    if (!res.ok) {
      setState("idle");
      setError(res.fieldErrors?.url ?? res.error);
      setErrorKey((k) => k + 1);
      return;
    }
    setState("success");
    toast.success(res.message);
    setUrl("");
    setTitle("");
    setNote("");
    setError(null);
    setTimeout(() => {
      setState("idle");
      router.refresh();
      onDone?.();
    }, 400);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <FormField label="Link" htmlFor="ref-url" error={error} errorKey={errorKey} hint="Leave empty for a text-only note.">
        <TextInput
          id="ref-url"
          type="url"
          inputMode="url"
          autoComplete="off"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://example.com/inspiration"
        />
      </FormField>
      <FormField label="Label" htmlFor="ref-title" optional>
        <TextInput
          id="ref-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Defaults to the page title"
          maxLength={160}
        />
      </FormField>
      <FormField label="Note" htmlFor="ref-note" optional>
        <TextInput
          id="ref-note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder={notePlaceholder}
          maxLength={500}
        />
      </FormField>
      <div className="flex justify-end">
        <SubmitButton state={state} size="sm" pendingLabel={pendingLabel} successLabel={successLabel} disabled={!url.trim() && !note.trim()}>
          <Send /> {submitLabel}
        </SubmitButton>
      </div>
    </form>
  );
}
