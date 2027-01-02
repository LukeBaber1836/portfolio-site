"use client";

import { useState } from "react";
import { Mail } from "lucide-react";
import { SiIcloud, SiProtonmail, SiZoho } from "react-icons/si";

import { detectEmailProvider, type KnownEmailProvider } from "@/lib/email-provider";
import { cn } from "@/lib/utils";

function GmailMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path fill="#4285F4" d="M2 6.5V19a1.5 1.5 0 0 0 1.5 1.5H6V11.2L2 8.1V6.5Z" />
      <path fill="#34A853" d="M18 11.2v9.3h2.5A1.5 1.5 0 0 0 22 19V6.5l-4 3.1v1.6Z" />
      <path fill="#FBBC05" d="M18 5.2v6l4-3.1V6a2 2 0 0 0-3.2-1.6l-.8.8Z" />
      <path fill="#EA4335" d="M6 11.2v-6l6 4.5 6-4.5v6l-6 4.5-6-4.5Z" />
      <path fill="#C5221F" d="M2 6v2.1l4 3.1v-6l-.8-.8A2 2 0 0 0 2 6Z" />
    </svg>
  );
}

function OutlookMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <rect x="9" y="4" width="13" height="16" rx="2" fill="#0364B8" />
      <path fill="#28A8EA" d="M22 7.5 15.5 12 9 7.5V6a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1.5Z" />
      <rect x="2" y="6.5" width="11" height="11" rx="2" fill="#0078D4" />
      <circle cx="7.5" cy="12" r="3" fill="none" stroke="#fff" strokeWidth="1.6" />
    </svg>
  );
}

function YahooMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <rect x="2" y="2" width="20" height="20" rx="5" fill="#6001D2" />
      <path fill="#fff" d="M6.8 7.5h2.6l2.1 4.8 2.1-4.8h2.6l-3.6 7.5v3.5h-2.2V15l-3.6-7.5Z" />
      <circle cx="17.2" cy="15.4" r="1.2" fill="#fff" />
    </svg>
  );
}

function ProviderGlyph({ provider, className }: { provider: KnownEmailProvider; className?: string }) {
  switch (provider) {
    case "gmail":
      return <GmailMark className={className} />;
    case "outlook":
      return <OutlookMark className={className} />;
    case "yahoo":
      return <YahooMark className={className} />;
    case "icloud":
      return <SiIcloud className={cn(className, "text-[#5AC8FA]")} aria-hidden />;
    case "proton":
      return <SiProtonmail className={cn(className, "text-[#8B6EFF]")} aria-hidden />;
    case "zoho":
      return <SiZoho className={cn(className, "text-[#E42527]")} aria-hidden />;
  }
}

/**
 * Shows the logo of common email providers (Gmail, Outlook, iCloud, Yahoo, Proton, Zoho),
 * or the website's favicon for custom business domains (e.g. name@company.com).
 */
export function EmailProviderIcon({ email, className }: { email: string; className?: string }) {
  const [broken, setBroken] = useState<Record<string, true>>({});
  const match = detectEmailProvider(email);
  const iconClass = cn("size-3.5 shrink-0", className);

  if (match.kind === "provider") {
    return (
      <span title={match.label} className="inline-flex shrink-0 items-center justify-center">
        <ProviderGlyph provider={match.provider} className={iconClass} />
      </span>
    );
  }

  if (match.kind === "domain" && !broken[match.faviconUrl]) {
    return (
      <img
        src={match.faviconUrl}
        alt=""
        title={match.label}
        onError={() => setBroken((prev) => ({ ...prev, [match.faviconUrl]: true }))}
        className={cn(iconClass, "rounded-[3px] object-contain")}
      />
    );
  }

  return <Mail className={cn(iconClass, "text-fg-3")} strokeWidth={1.75} aria-hidden />;
}
