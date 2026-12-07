import Header from "@/components/Header";
import GitHubCommitBG from "@/components/GitHubCommitBG";
import { GoldLight } from "@/components/shared/GoldLight";

export default function SiteLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <>
      {/* One shared light source for every brushed-gold surface (styles.md §2). */}
      <GoldLight />
      <GitHubCommitBG />
      <div className="site-scale relative z-10 flex min-h-dvh flex-col leading-normal">
        <Header />
        <main className="flex flex-1 flex-col">{children}</main>
      </div>
    </>
  );
}
