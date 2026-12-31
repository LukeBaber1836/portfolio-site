import type { Metadata } from "next";

import { CONTACT } from "@/components/site/contact-info";
import { LegalLink, LegalPage, type LegalSection } from "@/components/site/LegalPage";

export const metadata: Metadata = {
  title: "Terms of Service · Luke Baber",
  description: "The terms for using lukebaber.com, the client portal, and Luke Baber's services.",
  alternates: { canonical: "https://www.lukebaber.com/terms" },
};

const SECTIONS: LegalSection[] = [
  {
    id: "agreement",
    title: "The agreement",
    body: (
      <>
        <p>
          These terms are between you and Luke Baber (&quot;I&quot; or &quot;me&quot;), based in {CONTACT.location}. They
          cover this website, the client portal, and the work I do for you. By using any of them, you agree to these
          terms. If you&apos;re acting for a business, you confirm that you can agree on its behalf.
        </p>
        <p>If we&apos;ve signed a quote or contract that says something different, that document wins.</p>
      </>
    ),
  },
  {
    id: "work",
    title: "Quotes and project work",
    body: (
      <>
        <p>
          You get a written quote before work starts. It sets out what&apos;s included and whether the price is fixed or
          hourly. If you ask for something outside the quote, we&apos;ll agree on the cost before I start it.
        </p>
        <p>
          Dates are estimates unless the quote says otherwise. They depend on getting content, feedback, and access from
          you on time.
        </p>
      </>
    ),
  },
  {
    id: "payment",
    title: "Payment",
    body: (
      <p>
        Invoices are sent through Stripe and are due on the date shown. If you think an invoice is wrong, tell me before
        it&apos;s due and we&apos;ll sort it out. I may pause work while an invoice is overdue.
      </p>
    ),
  },
  {
    id: "account",
    title: "Your portal account",
    body: (
      <p>
        Portal accounts are by invitation. Keep your sign-in details to yourself, and tell me right away if you think
        someone else has used your account. You&apos;re responsible for what happens under your account until you tell
        me.
      </p>
    ),
  },
  {
    id: "content",
    title: "What you send me",
    body: (
      <p>
        You keep ownership of the files, text, images, and logos you share. You give me permission to use them for your
        project, and you confirm that you have the right to share them.
      </p>
    ),
  },
  {
    id: "ownership",
    title: "Who owns the finished work",
    body: (
      <>
        <p>Once you&apos;ve paid for it in full, you own the final work I made for you.</p>
        <p>
          I keep the tools, code, and methods I had before your project or that aren&apos;t specific to it. Where they
          are part of your finished work, you can keep using them there for as long as you like, at no extra cost. Fonts,
          stock images, and open-source software stay under their own licenses.
        </p>
      </>
    ),
  },
  {
    id: "third-parties",
    title: "Other companies' services",
    body: (
      <p>
        Your project may rely on services such as hosting, domains, or payment processing. Their own terms and prices
        apply, and I&apos;m not responsible for their outages or changes.
      </p>
    ),
  },
  {
    id: "acceptable-use",
    title: "Acceptable use",
    body: (
      <p>
        Don&apos;t break the law with this website or the portal, upload malware, try to reach another client&apos;s
        information, or interfere with how either one runs. I can suspend an account that does.
      </p>
    ),
  },
  {
    id: "ending",
    title: "Ending a project",
    body: (
      <p>
        Either of us can end a project by telling the other in writing. You pay for the work done up to that point, and
        I hand over the work you&apos;ve paid for. You can ask me to close your portal account at any time. Terms about
        payment, ownership, and liability still apply afterward.
      </p>
    ),
  },
  {
    id: "warranty",
    title: "No warranties",
    body: (
      <p>
        I do my work with reasonable care. Beyond that, and as far as the law allows, the website, portal, and services
        are provided &quot;as is&quot;, without warranties of any kind, including implied warranties of merchantability,
        fitness for a particular purpose, and non-infringement. I don&apos;t promise that they&apos;ll be free of errors
        or interruptions, or that they&apos;ll produce a particular business result.
      </p>
    ),
  },
  {
    id: "liability",
    title: "Limits on liability",
    body: (
      <>
        <p>
          As far as the law allows, neither of us is liable to the other for lost profits, lost data, or indirect or
          consequential damages. My total liability for any claim is limited to what you paid me in the 12 months before
          the claim arose.
        </p>
        <p>These limits don&apos;t apply to anything the law says can&apos;t be limited, or to invoices you owe.</p>
      </>
    ),
  },
  {
    id: "law",
    title: "Governing law",
    body: (
      <p>
        Texas law governs these terms. If we have a dispute, we&apos;ll try to settle it by talking first. If that
        doesn&apos;t work, it goes to the state or federal courts serving Smith County, Texas.
      </p>
    ),
  },
  {
    id: "changes",
    title: "Changes and contact",
    body: (
      <>
        <p>
          If these terms change, I&apos;ll update the date at the top and email portal clients about anything
          significant. Changes don&apos;t apply to work we&apos;ve already agreed on. If a court finds part of these
          terms unenforceable, the rest still applies.
        </p>
        <p>
          Questions? Email <LegalLink href={`mailto:${CONTACT.email}`}>{CONTACT.email}</LegalLink>.
        </p>
      </>
    ),
  },
];

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Service"
      lede="The ground rules for this website, the client portal, and the work I do for you."
      effective="December 30, 2026"
      other={{ label: "Privacy Policy", href: "/privacy" }}
      sections={SECTIONS}
    />
  );
}
