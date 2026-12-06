import Image from "next/image";

/** External link inside a case study. */
function A({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="text-white underline decoration-white/25 underline-offset-4 transition-colors hover:decoration-accent"
    >
      {children}
    </a>
  );
}

function Figure({ src, alt, caption }: { src: string; alt: string; caption: string }) {
  return (
    <figure className="flex flex-col gap-3">
      <div className="overflow-hidden rounded-lg border border-line bg-surface">
        <Image width={1600} height={900} className="h-auto w-full" src={src} alt={alt} />
      </div>
      <figcaption className="text-center text-xs text-fg-3">{caption}</figcaption>
    </figure>
  );
}

export type Project = {
  id: string;
  name: string;
  kind: string;
  summary: string;
  /** What I did on it, one line. */
  role: string;
  stack: string[];
  image: string;
  live: string;
  github: string;
  storyTitle: string;
  story: React.ReactNode;
};

export const PROJECTS: Project[] = [
  {
    id: "cloud-slicer",
    name: "Cloud Slicer",
    kind: "SaaS · REST API",
    summary: "Instant 3D-printing quotes through a REST API, built on the Prusa Slicer CLI.",
    role: "Product, API, dashboard and billing.",
    stack: ["Next.js", "TypeScript", "Python", "FastAPI", "Tailwind CSS"],
    image: "/assets/work/thumb1.png",
    live: "https://www.cloudslicer3d.com/",
    github: "https://github.com/Cloud-Slicer",
    storyTitle: "Why I built Cloud Slicer",
    story: (
      <>
        <p>
          One day I was browsing <A href="https://www.xometry.com/">Xometry&apos;s</A> website and noticed their
          seamless checkout. How were they generating manufacturing quotes on the fly? Anyone who has bought
          3D-printed parts knows the hardest part is getting bids. It takes several rounds of back-and-forth when
          all you want is a rough number, and it wastes time for the customer and the manufacturer.
        </p>
        <Figure src="/assets/work/thumb1/image1.png" alt="Xometry's quoting tool" caption="Xometry's quoting tool" />
        <p>
          Companies like <A href="https://www.xometry.com/">Xometry</A>, <A href="https://jlcpcb.com/">JLCPCB</A> and{" "}
          <A href="https://www.pcbway.com/">PCBWay</A> solved this with their own auto-quoting tools. But what about
          smaller manufacturers, the people running 3D-printing farms, who want to offer the same thing?
        </p>
        <p>
          The tools I found were either expensive and industrial, or rigid with no room to customise. So instead
          of building one more quoting tool, I built the foundation they all share: a REST API. With it, shops can
          build their own quoting tools, or any automation they want.
        </p>
        <Figure
          src="/assets/work/thumb1/image2.png"
          alt="A quoting tool built on the Cloud Slicer API"
          caption="A quoting tool built on Cloud Slicer's REST API"
        />
        <p>
          A few months later, <A href="https://www.cloudslicer3d.com/">Cloud Slicer is in beta</A>, with real users
          testing it and sending feedback. It&apos;s still evolving, and I&apos;m excited to see where it goes.
        </p>
      </>
    ),
  },
  {
    id: "poly-hammer",
    name: "Poly Hammer",
    kind: "Web app · Payments",
    summary: "Website, billing and build tooling for the Meta-Human DNA Blender add-on.",
    role: "Frontend, Stripe billing, FastAPI backend and CI/CD.",
    stack: ["Next.js", "TypeScript", "Python", "FastAPI", "Stripe", "Terraform", "GitHub Actions"],
    image: "/assets/work/thumb2.png",
    live: "https://www.polyhammer.com/",
    github: "https://github.com/poly-hammer",
    storyTitle: "My role at Poly Hammer",
    story: (
      <>
        <p>
          Poly Hammer was built with a partner who has years of experience in 3D animation and game design. I built
          the whole frontend and connected it to <A href="https://stripe.com/">Stripe</A> for sign-up and billing.
        </p>
        <p>
          I also built the backend in <A href="https://www.python.org/">Python</A> and{" "}
          <A href="https://fastapi.tiangolo.com/">FastAPI</A>, with fully automated CI/CD through{" "}
          <A href="https://github.com/features/actions">GitHub Actions</A> and{" "}
          <A href="https://www.terraform.io/">Terraform</A>, and thorough tests with{" "}
          <A href="https://pytest.org/">PyTest</A>.
        </p>
        <p>
          I also helped build the <span className="text-white">Poly Hammer Build Tool</span>, a command-line utility
          made with <A href="https://typer.tiangolo.com/">Typer</A> that compiles the source and produces the binaries
          Blender needs to load the add-on. It was a big job, and it taught me what production-grade really means.
        </p>
        <p>
          Today <span className="text-white">Poly Hammer serves several hundred active users a month</span>, and new
          customers still come in through the payment pipeline and backend I built.
        </p>
      </>
    ),
  },
  {
    id: "cowgirl-beef",
    name: "Cowgirl Beef",
    kind: "Small-business website",
    summary: "A western-style site for a grass-fed beef farm, with a custom order estimator.",
    role: "Brand palette, design and build.",
    stack: ["Next.js", "TypeScript", "Tailwind CSS", "Framer Motion"],
    image: "/assets/work/thumb3.png",
    live: "https://cowgirl-beef.vercel.app/",
    github: "https://github.com/LukeBaber1836/cowgirl_beef",
    storyTitle: "Designing for Cowgirl Beef",
    story: (
      <>
        <p>
          Cowgirl Beef wanted a site that felt modern but still carried the rustic character of Texas ranching. I
          tried several palettes before landing on a deep burgundy with light tan and quiet greys. It feels warm,
          grounded and unmistakably Texan.
        </p>
        <p>
          For the modern touch I used <A href="https://www.framer.com/motion/">Framer Motion</A> to build a{" "}
          <A href="https://cowgirl-beef.vercel.app/#about">draggable card gallery</A> and the{" "}
          <A href="https://cowgirl-beef.vercel.app/#products">Cowstimator</A>, which lets visitors work out the cost
          of a custom beef package before they call.
        </p>
        <p>
          Whether I nailed the look is your call. What I can say is that it pushed my design instincts in a very
          different direction, which is exactly what a good small-business site should do.
        </p>
      </>
    ),
  },
];
