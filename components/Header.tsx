import Link from "next/link";

import Nav from "./Nav";
import MobileNav from "./MobileNav";
import HeaderAuthButton from "./HeaderAuthButton";

const Header = () => {
  return (
    <header className="py-8 text-white xl:py-[clamp(3rem,5dvh,4.5rem)]">
      <div className="container mx-auto flex items-center justify-between">
        {/* logo */}
        <Link href="/" aria-label="Luke Baber, home">
          <span className="text-4xl font-semibold min-[1800px]:text-5xl">
            Luke<span className="text-accent">.</span>
          </span>
        </Link>

        {/* Desktop nav & login button. "Contact" doubles as the call to action. */}
        <div className="hidden items-center gap-8 xl:flex min-[1800px]:gap-10">
          <Nav />
          <HeaderAuthButton />
        </div>

        {/* Mobile nav */}
        <div className="xl:hidden">
          <MobileNav />
        </div>
      </div>
    </header>
  );
};

export default Header;
