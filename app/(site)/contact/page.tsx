"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, LoaderCircle, Mail, MapPin } from "lucide-react";

import { Button } from "@/components/ui/button";
import { FormField, TextArea, TextInput } from "@/components/shared/FormField";
import { FieldSelect, FieldSelectItem } from "@/components/shared/FieldSelect";
import { SuccessCheck } from "@/components/shared/SuccessCheck";
import { CopyValueButton } from "@/components/site/CopyValueButton";
import { CONTACT } from "@/components/site/contact-info";
import { SectionIntro } from "@/components/site/SectionIntro";

const SERVICES = [
  ["website", "New website"],
  ["website-redesign", "Website redesign"],
  ["automation", "Automation"],
  ["ai-consultation", "AI consultation"],
  ["3d-modeling-printing", "3D modelling / printing"],
  ["other", "Something else"],
];

const INFO = [
  { icon: Mail, label: "Email", value: CONTACT.email, href: `mailto:${CONTACT.email}`, copy: true },
  { icon: MapPin, label: "Location", value: CONTACT.location },
];

const Contact = () => {
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", phone: "", service: "", message: "" });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error("Failed to send.");
      setSuccess(true);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto grid gap-12 pt-14 pb-20 lg:grid-cols-[0.8fr_1.2fr] xl:gap-20 xl:pt-20 xl:pb-28">
      <div className="flex flex-col">
        <SectionIntro as="h1" title="Let's work together." />

        <ul className="mt-10 flex flex-col border-t border-line">
          {INFO.map(({ icon: Icon, label, value, href, copy }) => (
            <li key={label} className="flex min-h-[57px] items-center gap-4 border-b border-line py-3">
              <Icon className="size-4 shrink-0 text-fg-3" aria-hidden />
              <span className="w-20 shrink-0 text-sm text-fg-3">{label}</span>
              {href ? (
                <a href={href} className="truncate text-sm text-white transition-colors hover:text-accent-strong">
                  {value}
                </a>
              ) : (
                <span className="truncate text-sm text-white">{value}</span>
              )}
              {copy && <CopyValueButton value={value} label={label} className="-mr-1.5 ml-auto" />}
            </li>
          ))}
        </ul>

        <p className="mt-6 text-sm leading-6 text-fg-2">
          Clients use the portal to follow projects, share files, and pay invoices.
        </p>
        <nav aria-label="Legal" className="mt-1 flex flex-wrap gap-x-6 text-sm">
          <Link href="/privacy" className="inline-flex min-h-11 items-center text-fg-2 transition-colors hover:text-white">
            Privacy Policy
          </Link>
          <Link href="/terms" className="inline-flex min-h-11 items-center text-fg-2 transition-colors hover:text-white">
            Terms of Service
          </Link>
        </nav>
      </div>

      <div className="rounded-xl border border-line bg-surface p-5 sm:p-8">
        {success ? (
          <div className="flex min-h-[420px] flex-col items-center justify-center text-center" role="status">
            <span className="grid size-12 place-items-center rounded-full bg-success/15 text-success">
              <SuccessCheck className="size-6" />
            </span>
            <p className="mt-5 text-lg font-semibold text-white">Message sent.</p>
            <p className="mt-1 text-sm text-fg-2">Thanks, {form.firstName}. I&apos;ll be in touch soon.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <FormField label="First name" htmlFor="firstName">
                <TextInput id="firstName" name="firstName" autoComplete="given-name" className="h-11" value={form.firstName} onChange={handleChange} required />
              </FormField>
              <FormField label="Last name" htmlFor="lastName" optional>
                <TextInput id="lastName" name="lastName" autoComplete="family-name" className="h-11" value={form.lastName} onChange={handleChange} />
              </FormField>
              <FormField label="Email" htmlFor="email">
                <TextInput id="email" name="email" type="email" autoComplete="email" className="h-11" value={form.email} onChange={handleChange} required />
              </FormField>
              <FormField label="Phone" htmlFor="phone" optional>
                <TextInput id="phone" name="phone" type="tel" autoComplete="tel" className="h-11" value={form.phone} onChange={handleChange} />
              </FormField>
            </div>
            <FormField label="What do you need?" htmlFor="service" optional>
              <FieldSelect
                id="service"
                value={form.service}
                onValueChange={(val) => setForm((prev) => ({ ...prev, service: val }))}
                placeholder="Choose one"
                className="h-11 w-full"
              >
                {SERVICES.map(([value, label]) => (
                  <FieldSelectItem key={value} value={value}>
                    {label}
                  </FieldSelectItem>
                ))}
              </FieldSelect>
            </FormField>
            <FormField label="Message" htmlFor="message" error={error || null}>
              <TextArea
                id="message"
                name="message"
                className="min-h-36"
                placeholder="A bit about your business and what you have in mind."
                value={form.message}
                onChange={handleChange}
                required
              />
            </FormField>
            <Button type="submit" size="xl" disabled={loading} className="w-full sm:w-fit">
              {loading ? (
                <>
                  <LoaderCircle className="animate-spin" />
                  Sending…
                </>
              ) : (
                <>
                  Send message
                  <ArrowRight />
                </>
              )}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
};

export default Contact;
