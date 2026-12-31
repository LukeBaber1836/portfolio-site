import type { Metadata } from "next";

import { CONTACT } from "@/components/site/contact-info";
import { LegalLink, LegalPage, LegalRows, type LegalSection } from "@/components/site/LegalPage";

export const metadata: Metadata = {
  title: "Privacy Policy · Luke Baber",
  description: "What lukebaber.com and the client portal collect, why, and who else handles it.",
  alternates: { canonical: "https://www.lukebaber.com/privacy" },
};

const email = <LegalLink href={`mailto:${CONTACT.email}`}>{CONTACT.email}</LegalLink>;

// Keep this in step with the code: a new integration, cookie, or stored field belongs here too.
const SECTIONS: LegalSection[] = [
  {
    id: "collect",
    title: "What I collect",
    body: (
      <>
        <LegalRows
          rows={[
            {
              name: "Contact form",
              detail:
                "Your name, email, and message, plus your phone number and the service you picked if you add them. The form sends me an email.",
            },
            {
              name: "Portal account",
              detail:
                "Your name, email, and password. The password is stored as a hash, so I can't read it. I may also keep your company name and phone number.",
            },
            {
              name: "Sign-ins",
              detail:
                "The IP address and browser for each session. You can see your devices and sign them out in portal settings.",
            },
            {
              name: "Project work",
              detail:
                "Requests, files, reference links, feedback, and social profiles you add, comments you pin on your site, and the hours, updates, and notes I record.",
            },
            {
              name: "Billing",
              detail:
                "Invoices, amounts, and payment status. Stripe collects your payment details. I never see your full card number.",
            },
            {
              name: "Server logs",
              detail: "My hosting provider logs basic request details, such as IP address, browser, and the page requested.",
            },
          ]}
        />
        <p>This website has no advertising or analytics trackers.</p>
      </>
    ),
  },
  {
    id: "google",
    title: "Google sign-in",
    body: (
      <>
        <p>
          Signing in with Google is optional. If you use it, Google shares your name, email address, profile picture,
          and Google account ID, along with the tokens that confirm the sign-in. They are stored with your portal
          account.
        </p>
        <p>
          I use this information only to create your account, match it to your invitation, sign you in, and show who you
          are in the portal. I don&apos;t ask for access to your Gmail, Drive, Calendar, or contacts.
        </p>
        <p>
          Google user data is shared only with the providers that host the portal and its database, or when the law
          requires it. It is never sold, used for advertising, or used to train AI models. My use of information
          received from Google APIs follows the{" "}
          <LegalLink href="https://developers.google.com/terms/api-services-user-data-policy">
            Google API Services User Data Policy
          </LegalLink>
          , including its Limited Use requirements.
        </p>
        <p>
          You can disconnect the portal at any time in your{" "}
          <LegalLink href="https://myaccount.google.com/connections">Google account settings</LegalLink>. To have the
          stored details deleted as well, email me.
        </p>
      </>
    ),
  },
  {
    id: "use",
    title: "How I use it",
    body: (
      <>
        <p>
          I use your information to reply to you, do the work you hired me for, run the portal, send invoices, keep
          accounts secure, and meet tax and legal obligations.
        </p>
        <p>
          The portal emails you about invoices, receipts, sign-in codes, and project progress. You can turn off project
          updates and weekly summaries in portal settings.
        </p>
        <p>
          I can see everything in your portal, and I can open it as you see it to help with a problem.
        </p>
      </>
    ),
  },
  {
    id: "share",
    title: "Who else handles it",
    body: (
      <>
        <p>I don&apos;t sell your information. These services process it so the site and portal can work:</p>
        <LegalRows
          rows={[
            { name: "Vercel", detail: "Hosts this website and the portal." },
            { name: "Neon", detail: "Runs the portal database and sign-in." },
            { name: "Stripe", detail: "Creates invoices and takes payments." },
            { name: "Resend", detail: "Delivers contact form messages and portal emails." },
            {
              name: "Google",
              detail:
                "Handles Google sign-in and my email inbox. It also supplies site icons and speed-tests client websites, which involves sending it the website's address.",
            },
            { name: "Microlink", detail: "Takes preview screenshots of project sites and reference links. It receives the link." },
            {
              name: "Have I Been Pwned",
              detail:
                "Checks new passwords against known breaches. It receives the first five characters of a scrambled version, never the password.",
            },
          ]}
        />
        <p>
          Files you upload go to storage I manage at storage.lukebaber.com. I may also disclose information when the law
          requires it, or to protect someone&apos;s rights or safety.
        </p>
      </>
    ),
  },
  {
    id: "cookies",
    title: "Cookies",
    body: (
      <p>
        The portal uses cookies to sign you in, keep you signed in, and remember whether your sidebar is open. The site
        review toolbar keeps a few settings in your browser tab until you close it. If you block cookies, the public
        pages still work, but you won&apos;t be able to sign in.
      </p>
    ),
  },
  {
    id: "retention",
    title: "How long I keep it",
    body: (
      <p>
        I keep account and project records while we work together and afterward, so you can come back to them. You can
        ask me to delete them at any time. I keep invoices and payment records for as long as tax and accounting rules
        require.
      </p>
    ),
  },
  {
    id: "choices",
    title: "Your choices",
    body: (
      <>
        <p>
          Email {email} to get a copy of your information, correct it, or have it deleted. I&apos;ll reply within 45 days
          and may need to confirm it&apos;s you first. If I have to keep something, such as an invoice, I&apos;ll tell
          you.
        </p>
        <p>You can change your name, password, and email preferences yourself in portal settings.</p>
      </>
    ),
  },
  {
    id: "security",
    title: "Security",
    body: (
      <p>
        Connections to the site are encrypted, and each client can open only their own projects in the portal. No system
        is perfectly secure. If a breach affects your information, I&apos;ll notify you as the law requires.
      </p>
    ),
  },
  {
    id: "other-sites",
    title: "Client websites",
    body: (
      <p>
        This policy covers lukebaber.com and the client portal. Websites I build for clients belong to those businesses
        and have their own policies. Some clients connect their site&apos;s analytics so we can both see traffic
        figures in the portal.
      </p>
    ),
  },
  {
    id: "children",
    title: "Children",
    body: (
      <p>
        This site is for businesses. I don&apos;t knowingly collect information from children under 13. If you think a
        child has sent me something, email me and I&apos;ll delete it.
      </p>
    ),
  },
  {
    id: "changes",
    title: "Changes and contact",
    body: (
      <>
        <p>
          If this policy changes, I&apos;ll update the date at the top. I&apos;ll email portal clients about any change
          that affects how their information is used.
        </p>
        <p>
          Questions go to Luke Baber in {CONTACT.location}, at {email}.
        </p>
      </>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      lede="What this website and the client portal collect, why I need it, and who else handles it."
      effective="December 30, 2026"
      other={{ label: "Terms of Service", href: "/terms" }}
      sections={SECTIONS}
    />
  );
}
