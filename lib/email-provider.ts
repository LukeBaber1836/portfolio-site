import { faviconForUrl } from "@/lib/references/preview";

export type KnownEmailProvider =
  | "gmail"
  | "outlook"
  | "icloud"
  | "yahoo"
  | "proton"
  | "zoho";

export type EmailProviderMatch =
  | { kind: "provider"; provider: KnownEmailProvider; label: string }
  | { kind: "domain"; domain: string; label: string; faviconUrl: string }
  | { kind: "unknown" };

const PROVIDERS: readonly { id: KnownEmailProvider; label: string; domains: readonly string[] }[] = [
  { id: "gmail", label: "Gmail", domains: ["gmail.com", "googlemail.com"] },
  {
    id: "outlook",
    label: "Outlook",
    domains: ["outlook.com", "hotmail.com", "live.com", "msn.com", "outlook.co.uk", "hotmail.co.uk"],
  },
  { id: "icloud", label: "iCloud Mail", domains: ["icloud.com", "me.com", "mac.com"] },
  { id: "yahoo", label: "Yahoo Mail", domains: ["yahoo.com", "ymail.com", "rocketmail.com"] },
  { id: "proton", label: "Proton Mail", domains: ["proton.me", "protonmail.com", "pm.me", "protonmail.ch"] },
  { id: "zoho", label: "Zoho Mail", domains: ["zoho.com", "zohomail.com"] },
];

/** Extracts the email's domain and classifies it as a common provider or a custom website domain. */
export function detectEmailProvider(email: string): EmailProviderMatch {
  const trimmed = email.trim().toLowerCase();
  const at = trimmed.lastIndexOf("@");
  if (at < 1 || at === trimmed.length - 1) return { kind: "unknown" };
  const domain = trimmed.slice(at + 1);
  if (!domain.includes(".") || /[\s<>]/.test(domain)) return { kind: "unknown" };

  for (const p of PROVIDERS) {
    if (p.domains.includes(domain)) {
      return { kind: "provider", provider: p.id, label: p.label };
    }
  }

  const faviconUrl = faviconForUrl(`https://${domain}`);
  if (!faviconUrl) return { kind: "unknown" };
  return { kind: "domain", domain, label: domain, faviconUrl };
}
