import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import Nav from "./Nav";
import MobileNav from "./MobileNav";
import HeaderAuthButton from "./HeaderAuthButton";

const Header = () => {
  return (
    <header className="border-b border-line">
      <div className="container mx-auto flex h-16 items-center justify-between gap-6">
        <Link href="/" className="text-2xl font-semibold tracking-tight" aria-label="Luke Baber, home">
          Luke<span className="text-accent">.</span>
        </Link>

        <div className="hidden items-center gap-6 xl:flex">
          <Nav />
          <div className="h-5 w-px bg-line-strong" aria-hidden />
          <div className="flex items-center gap-2">
            <HeaderAuthButton />
            <Button asChild>
              <Link href="/contact">
                Start a project
                <ArrowRight />
              </Link>
            </Button>
          </div>
        </div>

        <div className="xl:hidden">
          <MobileNav />
        </div>
      </div>
    </header>
  );
};

export default Header;
