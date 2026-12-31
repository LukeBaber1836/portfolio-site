import Link from "next/link";

import { GoldLight } from "@/components/shared/GoldLight";
import { HazeBackground } from "@/components/site/HazeBackground";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <GoldLight />
      {/* The homepage's gold haze, so sign-in feels like the same site. */}
      <HazeBackground />
      <div className="relative z-10 flex min-h-dvh flex-col leading-normal">
        <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-5 py-6">
          <Link href="/" className="text-xl font-semibold">
            Luke<span className="text-accent">.</span>
          </Link>
          <Link href="/contact" className="text-[13px] text-fg-3 transition-colors hover:text-white">
            Need help?
          </Link>
        </header>
        <main className="flex flex-1 items-start justify-center px-4 pb-16 pt-6 sm:items-center sm:pt-0">
          <div className="app-enter w-full max-w-sm">{children}</div>
        </main>
        <p className="px-5 pb-8 text-center text-xs leading-5 text-fg-2">
          By using the portal, you agree to the{" "}
          <Link href="/terms" className="text-white underline-offset-4 hover:underline">
            Terms of Service
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="text-white underline-offset-4 hover:underline">
            Privacy Policy
          </Link>
          .
        </p>
      </div>
    </>
  );
}
