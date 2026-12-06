"use client";

import { Disclosure } from "@/components/shared/Disclosure";

const FAQ = [
  {
    q: "How much does it cost?",
    a: "Depends on scope. After a short call you get a written quote before any work starts.",
  },
  {
    q: "Can I update the site myself?",
    a: "Yes. I set up the parts you want to edit so you don't need a developer.",
  },
  {
    q: "What can be automated?",
    a: "If you do it the same way every week, it can probably run on its own.",
  },
  {
    q: "Do you work outside Texas?",
    a: "Yes. Everything runs through calls and your client portal.",
  },
]

export function ServiceFaq() {
  return (
    <div className="divide-y divide-line border-y border-line">
      {FAQ.map((item) => (
        <Disclosure key={item.q} title={item.q} headClassName="py-4 text-[15px]">
          <p className="max-w-[62ch] pb-5 text-sm leading-7 text-fg-2">{item.a}</p>
        </Disclosure>
      ))}
    </div>
  );
}
