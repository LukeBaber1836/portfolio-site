import { Body, Container, Head, Html, Link, Preview, Section, Text } from "@react-email/components";

/*
 * Brand email layout, in the app's flat system (styles.md §2): separation from
 * lightness steps and 1px hairlines, no shadows, 12px max radius, brushed gold
 * only on the one primary button. Email clients can't read our CSS, so tokens are inlined.
 * Built light-first: the inline (base) colors are the LIGHT palette, so any
 * client that ignores our dark-mode signals entirely (most of Gmail) still
 * renders a normal, legible, dark-text-on-light-card email instead of relying
 * on a forced dark scheme it might not actually honor.
 * Three layers add the dark variant where a client actually supports it:
 *  1. `color-scheme: light dark` + `supported-color-schemes: light dark` metas
 *     tell capable clients we support both — no auto-inversion needed.
 *  2. `@media (prefers-color-scheme: dark)` overrides the `.em-*` classes with
 *     the dark palette (Apple Mail, iOS/Android Mail, Gmail webmail dark theme).
 *  3. `[data-ogsc]` / `[data-ogsb]` attribute selectors catch Outlook.com /
 *     Windows Mail's proprietary dark-mode signal, same overrides.
 * Hex colors only (Gmail drops rgba in some contexts). Never pure #000/#fff.
 * The CTA button is exempt from all of this: its deep gold face and off-white
 * text are fixed regardless of scheme (see `button` below for why white).
 */
const light = {
  page: "#f4f4f6",
  card: "#ffffff",
  line: "#e4e4e7",
  inset: "#f4f4f6",
  text: "#3f3f46",
  heading: "#18181b",
  muted: "#6b6b74",
  faint: "#8b8b94",
  gold: "#8a6416",
};
// The app's dark tokens: background, surface, surface-2, hairline (white 7% on surface), fg-2, fg-3.
const dark = {
  page: "#141416",
  card: "#18181b",
  line: "#2a2a2e",
  inset: "#1d1d20",
  text: "#e4e4e7",
  heading: "#ffffff",
  muted: "#a0a0a8",
  faint: "#6c6c74",
  gold: "#f3d076",
};

/**
 * Deep brushed-gold button with off-white text. Gmail's apps recolour link text to white in
 * dark mode and ignore our <style> overrides, so white is the intended colour, not a fallback:
 * every stop in the ramp keeps off-white text at WCAG AA (≥4.5:1, peak #94701f ≈ 4.6:1).
 * A lighter 1px rim gives the metal edge without sitting under the text. Dark backgrounds
 * also survive Gmail's dark-mode inversion mostly unchanged. `face` is the solid fallback
 * where gradients are dropped (Outlook paints it via bgcolor).
 */
const button = {
  face: "#7f5c17",
  ramp: "linear-gradient(100deg, #6a4c10 0%, #7f5c17 24%, #94701f 50%, #7f5c17 76%, #6a4c10 100%)",
  rim: "#b08636",
  text: "#fffdf5",
};

/** Legacy `bgcolor` attribute (Outlook/old-client fallback); React renders it, but its td typings omit it. */
const bg = (color: string) => ({ bgcolor: color }) as Record<string, string>;

const font = "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, 'Courier New', monospace";

export type EmailRow = { label: string; value: string; strong?: boolean };

export type BaseEmailProps = {
  preview: string;
  heading: string;
  greeting?: string;
  paragraphs: string[];
  code?: string;
  rows?: EmailRow[];
  cta?: { label: string; href: string };
  footnote?: string;
  appUrl: string;
};

/** Bulletproof brushed-gold button: table cell carries the colour so Outlook still paints it. */
function GoldButton({ href, label }: { href: string; label: string }) {
  return (
    <table role="presentation" cellPadding={0} cellSpacing={0} border={0} style={{ borderCollapse: "separate", margin: "28px 0 8px" }}>
      <tbody>
        <tr>
          <td
            align="center"
            {...bg(button.face)}
            style={{
              borderRadius: 6,
              backgroundColor: button.face,
              backgroundImage: button.ramp,
              border: `1px solid ${button.rim}`,
            }}
          >
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="em-btn"
              style={{
                display: "inline-block",
                padding: "11px 22px",
                fontFamily: font,
                fontSize: 14,
                fontWeight: 600,
                lineHeight: "18px",
                color: button.text,
                textDecoration: "none",
                borderRadius: 6,
              }}
            >
              {/* Gmail iOS dark-mode fix: it inverts this white text to dark; screen + difference
                  blending over black flips it back to white. Only Gmail matches `u + .body`.
                  Both layers are blocks with one fixed line height so they're exactly the same box:
                  as inline-blocks, the outer one grew a descender gap under the text in iOS's fallback
                  font, which showed as a light "underline" strip. */}
              <span className="gm-screen" style={{ display: "block", lineHeight: "18px", textDecoration: "none" }}>
                <span className="gm-difference" style={{ display: "block", lineHeight: "18px", textDecoration: "none" }}>
                  {label}
                </span>
              </span>
            </a>
          </td>
        </tr>
      </tbody>
    </table>
  );
}

const darkRules = `body, .em-page { background-color:${dark.page} !important; }
  .em-card { background-color:${dark.card} !important; border-color:${dark.line} !important; }
  .em-code { background-color:${dark.inset} !important; color:${dark.heading} !important; border-color:${dark.line} !important; }
  .em-text { color:${dark.text} !important; }
  .em-heading { color:${dark.heading} !important; }
  .em-gold { color:${dark.gold} !important; }
  .em-muted { color:${dark.muted} !important; }
  .em-faint { color:${dark.faint} !important; }
  .em-divider { border-color:${dark.line} !important; }`;

// Same rules, scoped under Outlook.com's dark-mode attributes.
const outlookDarkRules = darkRules
  .split("\n")
  .map((rule) => {
    const [selectors, body] = rule.trim().split(" {");
    const scoped = selectors!
      .split(",")
      .map((s) => `[data-ogsc] ${s.trim()}, [data-ogsb] ${s.trim()}`)
      .join(", ");
    return `${scoped} {${body}`;
  })
  .join("\n");

export function BaseEmail({ preview, heading, greeting, paragraphs, code, rows, cta, footnote, appUrl }: BaseEmailProps) {
  return (
    <Html lang="en" style={{ backgroundColor: light.page }}>
      <Head>
        <meta name="color-scheme" content="light dark" />
        <meta name="supported-color-schemes" content="light dark" />
        <style>{`:root { color-scheme: light dark; supported-color-schemes: light dark; }
body { background-color: ${light.page}; margin: 0; }
/* Button text is off-white on purpose. Gmail iOS inverts it in dark mode; the gm-* blend layers undo that. */
u + .body .em-btn { color:${button.text} !important; text-decoration:none !important; }
u + .body .em-btn span { text-decoration:none !important; }
u + .body .gm-screen { background:#000000; mix-blend-mode:screen; }
u + .body .gm-difference { background:#000000; mix-blend-mode:difference; }
@media (prefers-color-scheme: dark) {
  ${darkRules}
}
${outlookDarkRules}`}</style>
      </Head>
      <Preview>{preview}</Preview>
      <Body className="body" style={{ backgroundColor: light.page, margin: 0, padding: 0, fontFamily: font, color: light.text }}>
        <table role="presentation" width="100%" cellPadding={0} cellSpacing={0} border={0} {...bg(light.page)} style={{ backgroundColor: light.page, width: "100%" }}>
          <tbody>
            <tr>
              <td align="center" className="em-page" {...bg(light.page)} style={{ backgroundColor: light.page, padding: "36px 12px" }}>
                <Container style={{ maxWidth: 560, width: "100%", margin: "0 auto" }}>
                  <Text className="em-heading" style={{ color: light.heading, fontFamily: font, fontSize: 24, fontWeight: 700, lineHeight: "30px", margin: "0 0 20px 2px" }}>
                    Luke<span className="em-gold" style={{ color: light.gold }}>.</span>
                  </Text>

                  {/* Flat card: one hairline, no shadow. */}
                  <table
                    role="presentation"
                    width="100%"
                    cellPadding={0}
                    cellSpacing={0}
                    border={0}
                    {...bg(light.card)}
                    style={{ backgroundColor: light.card, borderCollapse: "separate", borderRadius: 12 }}
                  >
                    <tbody>
                      <tr>
                        <td
                          className="em-card"
                          {...bg(light.card)}
                          style={{ backgroundColor: light.card, border: `1px solid ${light.line}`, borderRadius: 12, padding: "32px 28px" }}
                        >
                          <Text className="em-heading" style={{ color: light.heading, fontFamily: font, fontSize: 20, fontWeight: 700, lineHeight: "28px", margin: "0 0 18px" }}>
                            {heading}
                          </Text>
                          {greeting && <Text className="em-text" style={textStyle}>{greeting}</Text>}
                          {paragraphs.map((p, i) => (
                            <Text key={i} className="em-text" style={textStyle}>
                              {p}
                            </Text>
                          ))}

                          {code && (
                            <table role="presentation" width="100%" cellPadding={0} cellSpacing={0} border={0} style={{ margin: "24px 0", borderCollapse: "separate" }}>
                              <tbody>
                                <tr>
                                  <td
                                    align="center"
                                    className="em-code"
                                    {...bg(light.inset)}
                                    style={{
                                      backgroundColor: light.inset,
                                      border: `1px solid ${light.line}`,
                                      borderRadius: 8,
                                      padding: "18px 0",
                                      fontFamily: font,
                                      fontSize: 32,
                                      fontWeight: 700,
                                      letterSpacing: 12,
                                      color: light.heading,
                                    }}
                                  >
                                    {code}
                                  </td>
                                </tr>
                              </tbody>
                            </table>
                          )}

                          {rows && rows.length > 0 && (
                            <table
                              role="presentation"
                              width="100%"
                              cellPadding={0}
                              cellSpacing={0}
                              border={0}
                              className="em-divider"
                              style={{ margin: "22px 0 6px", borderTop: `1px solid ${light.line}` }}
                            >
                              <tbody>
                                {rows.map((r, i) => (
                                  <tr key={i}>
                                    <td className="em-muted em-divider" style={{ ...cellStyle, color: light.muted }}>{r.label}</td>
                                    <td
                                      align="right"
                                      className={(r.strong ? "em-gold " : "em-heading ") + "em-divider"}
                                      style={{
                                        ...cellStyle,
                                        color: r.strong ? light.gold : light.heading,
                                        fontSize: r.strong ? 16 : 13,
                                        fontWeight: r.strong ? 700 : 400,
                                      }}
                                    >
                                      {r.value}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          )}

                          {cta && <GoldButton href={cta.href} label={cta.label} />}

                          {footnote && (
                            <Text className="em-faint" style={{ ...textStyle, color: light.faint, fontSize: 12, lineHeight: "20px", margin: "22px 0 0" }}>{footnote}</Text>
                          )}
                        </td>
                      </tr>
                    </tbody>
                  </table>

                  <Section style={{ padding: "20px 4px 0" }}>
                    <Text className="em-faint" style={{ color: light.faint, fontFamily: font, fontSize: 12, lineHeight: "18px", margin: 0 }}>
                      Luke Baber · Web development, design &amp; automation · Tyler, TX
                    </Text>
                    <Text className="em-faint" style={{ color: light.faint, fontFamily: font, fontSize: 12, lineHeight: "18px", margin: "6px 0 0" }}>
                      <Link href={`${appUrl}/portal`} className="em-gold" style={{ color: light.gold, textDecoration: "none" }}>
                        Client portal
                      </Link>
                      {"  ·  "}
                      <Link href={appUrl} className="em-muted" style={{ color: light.muted, textDecoration: "none" }}>
                        lukebaber.com
                      </Link>
                    </Text>
                  </Section>
                </Container>
              </td>
            </tr>
          </tbody>
        </table>
      </Body>
    </Html>
  );
}

const textStyle = { color: light.text, fontFamily: font, fontSize: 14, lineHeight: "24px", margin: "0 0 14px" };
const cellStyle = { fontFamily: font, fontSize: 13, padding: "11px 0", borderBottom: `1px solid ${light.line}` };
