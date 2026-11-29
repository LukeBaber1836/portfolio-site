import { formatAgo, formatVital, healthVerdict, ratingLabel, scoreBand, type HealthVerdict, type VitalMetric } from "@/lib/analytics/format";
import type { SiteHealthCheck, Vital, VitalRating, WebVitals } from "@/lib/analytics/types";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

const DOT: Record<VitalRating, string> = {
  good: "bg-success",
  "needs-improvement": "bg-warning",
  poor: "bg-danger",
};

const HEADLINE: Record<HealthVerdict, { title: string; sentence: string; dot: string }> = {
  good: {
    title: "Fast and healthy",
    sentence: "Pages load quickly and respond well for visitors.",
    dot: "bg-success",
  },
  "needs-improvement": {
    title: "Could be faster",
    sentence: "Some visitors wait longer than they should.",
    dot: "bg-warning",
  },
  poor: {
    title: "Slow for many visitors",
    sentence: "Pages take a long time to load for many visitors.",
    dot: "bg-danger",
  },
  unreachable: {
    title: "Site unreachable",
    sentence: "The site didn't respond on the last check.",
    dot: "bg-danger",
  },
  unknown: {
    title: "Not checked yet",
    sentence: "The first check runs within a day.",
    dot: "bg-fg-3",
  },
};

const VITAL_ROWS: {
  key: "lcp" | "inp" | "cls";
  metric: VitalMetric;
  name: string;
  tag: string;
  hint: string;
}[] = [
  {
    key: "lcp",
    metric: "lcp",
    name: "Loading",
    tag: "LCP",
    hint: "How fast the main content appears",
  },
  {
    key: "inp",
    metric: "inp",
    name: "Responsiveness",
    tag: "INP",
    hint: "How fast it reacts to taps and clicks",
  },
  {
    key: "cls",
    metric: "cls",
    name: "Visual stability",
    tag: "CLS",
    hint: "Whether things jump around while loading",
  },
];

const SCORES: { key: keyof SiteHealthCheck["scores"]; label: string }[] = [
  { key: "performance", label: "Performance" },
  { key: "accessibility", label: "Accessibility" },
  { key: "bestPractices", label: "Best practices" },
  { key: "seo", label: "SEO" },
];

function Dot({ className }: { className: string }) {
  return <span aria-hidden className={cn("inline-block size-1.5 shrink-0 rounded-full", className)} />;
}

function Rating({ rating }: { rating: VitalRating }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-fg-2">
      <Dot className={DOT[rating]} />
      {ratingLabel(rating)}
    </span>
  );
}

function VitalRow({ row, vital }: { row: (typeof VITAL_ROWS)[number]; vital: Vital | null }) {
  return (
    <li className="flex items-center justify-between gap-4 py-2.5">
      <div className="min-w-0">
        <p className="text-[13px] text-white">
          {row.name} <span className="ml-1 text-[11px] text-fg-3">{row.tag}</span>
        </p>
        <p className="text-xs text-fg-3">{row.hint}</p>
      </div>
      {vital ? (
        <div className="flex shrink-0 flex-col items-end gap-0.5">
          <span className="text-[13px] font-medium tabular-nums text-white">{formatVital(row.metric, vital.p75)}</span>
          <Rating rating={vital.rating} />
        </div>
      ) : (
        <span className="shrink-0 text-xs text-fg-3">Not enough visits yet</span>
      )}
    </li>
  );
}

function sslLine(expiresAt: string | null) {
  const now = Date.now();
  if (!expiresAt) return null;
  const days = Math.floor((new Date(expiresAt).getTime() - now) / 86_400_000);
  if (Number.isNaN(days)) return null;
  const date = formatDate(expiresAt);
  if (days < 0) return { text: `SSL expired ${date}`, tone: "text-danger" };
  if (days < 14) return { text: `SSL expires ${date}`, tone: "text-warning" };
  return { text: `SSL valid until ${date}`, tone: "text-fg-2" };
}

/** Flat site-health panel: verdict, real-visitor vitals, Lighthouse scores, availability. */
export function SiteHealthPanel({
  check,
  vitals,
  admin = false,
  action,
}: {
  check: SiteHealthCheck | null;
  vitals: WebVitals | null;
  admin?: boolean;
  action?: React.ReactNode;
}) {
  const verdict = healthVerdict(check, vitals);
  const head = HEADLINE[verdict];
  const unreachable = !!check && (check.httpStatus === null || check.httpStatus >= 500);
  const ssl = check ? sslLine(check.tlsExpiresAt) : null;
  const hasScores = !!check && Object.values(check.scores).some((s) => s !== null);

  return (
    <div className="overflow-hidden rounded-lg border border-line bg-surface">
      <div className="flex items-start gap-3 border-b border-line px-4 py-3.5">
        <span className="mt-[7px]">
          <Dot className={head.dot} />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-medium text-white">{head.title}</p>
          <p className="text-[13px] text-fg-2">{head.sentence}</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 lg:divide-x lg:divide-line">
        <div className="px-4 py-3.5">
          <p className="text-xs font-medium text-fg-2">Real visitor speed · last 28 days</p>
          {vitals ? (
            <ul className="mt-1 divide-y divide-line">
              {VITAL_ROWS.map((row) => (
                <VitalRow key={row.key} row={row} vital={vitals[row.key]} />
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-[13px] text-fg-3">Not enough visits yet to measure real visitor speed.</p>
          )}
        </div>

        <div className="divide-y divide-line border-t border-line lg:border-t-0">
          <div className="px-4 py-3.5">
            <p className="text-xs font-medium text-fg-2">Lighthouse · mobile</p>
            {!hasScores ? (
              <p className="mt-2 text-[13px] text-fg-3">No speed test results yet.</p>
            ) : (
              <>
                <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3">
                  {SCORES.map(({ key, label }) => {
                    const score = check?.scores[key] ?? null;
                    return (
                      <div key={key}>
                        <dt className="text-xs text-fg-3">{label}</dt>
                        <dd className="mt-0.5 flex items-center gap-2 text-lg font-medium tabular-nums text-white">
                          {score === null ? (
                            <span className="text-fg-3">{"—"}</span>
                          ) : (
                            <>
                              {Math.round(score)}
                              <span className="sr-only">, {ratingLabel(scoreBand(score))}</span>
                              <Dot className={DOT[scoreBand(score)]} />
                            </>
                          )}
                        </dd>
                      </div>
                    );
                  })}
                </dl>
                <p className="mt-3 text-xs text-fg-3">Lab test on a mid-range phone</p>
              </>
            )}
          </div>

          <div className="space-y-1 px-4 py-3.5 text-[13px]">
            {!check ? (
              <p className="text-fg-3">Uptime and Lighthouse are checked daily.</p>
            ) : (
              <>
                <p className="flex items-center gap-2 text-white">
                  <Dot className={unreachable ? "bg-danger" : "bg-success"} />
                  {unreachable ? "Unreachable" : check.responseMs !== null ? `Online · responds in ${Math.round(check.responseMs)} ms` : "Online"}
                </p>
                {ssl && <p className={cn("pl-3.5", ssl.tone)}>{ssl.text}</p>}
              </>
            )}
          </div>
        </div>
      </div>

      <div className="flex min-h-12 flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-2">
        <div className="min-w-0 text-xs text-fg-3">
          {check && <span>Checked {formatAgo(check.checkedAt)}</span>}
          {admin && check?.error && <span className={cn("ml-3", hasScores ? "text-fg-3" : "text-danger")}>{check.error}</span>}
        </div>
        {action}
      </div>
    </div>
  );
}
