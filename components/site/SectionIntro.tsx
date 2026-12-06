import { cn } from "@/lib/utils";

/**
 * Marketing section heading: a short sentence-case label with a gold dot,
 * a display title and an optional lede. No uppercase eyebrows (styles.md §11).
 */
export function SectionIntro({
  label,
  title,
  lede,
  align = "left",
  className,
  as: Heading = "h2",
}: {
  label?: string;
  title: React.ReactNode;
  lede?: React.ReactNode;
  align?: "left" | "center";
  className?: string;
  as?: "h1" | "h2";
}) {
  return (
    <div className={cn("flex flex-col gap-4", align === "center" && "items-center text-center", className)}>
      {label && (
        <p className="flex items-center gap-2 text-sm text-fg-2">
          <span className="size-1.5 rounded-full bg-accent" aria-hidden />
          {label}
        </p>
      )}
      <Heading
        className={cn(
          "max-w-[22ch] text-balance font-semibold tracking-[-0.03em] text-white",
          Heading === "h1" ? "text-[36px] leading-[1.08] sm:text-[48px] xl:text-[56px]" : "text-[28px] leading-[1.12] sm:text-[36px] xl:text-[40px]",
        )}
      >
        {title}
      </Heading>
      {lede && <p className="max-w-[60ch] text-pretty text-base leading-7 text-fg-2">{lede}</p>}
    </div>
  );
}
