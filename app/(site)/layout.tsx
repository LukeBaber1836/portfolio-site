import Header from "@/components/Header";
import { GoldLight } from "@/components/shared/GoldLight";
import { HazeBackground } from "@/components/site/HazeBackground";

export default function SiteLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <>
      {/* One shared light source for every brushed-gold surface (styles.md §2). */}
      <GoldLight />
      {/* Faint gold light leak and film grain behind every page. */}
      <HazeBackground />
      <div className="site-scale relative z-10 flex min-h-dvh flex-col leading-normal">
        <Header />
        <main className="flex flex-1 flex-col">{children}</main>
      </div>
    </>
  );
}
