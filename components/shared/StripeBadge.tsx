import { FaStripeS } from "react-icons/fa6";

import { cn } from "@/lib/utils";

/** Rounded white square with Stripe's purple "S" mark, shown on invoice rows. */
export function StripeBadge({ size = "md", className }: { size?: "sm" | "md"; className?: string }) {
  return (
    <span
      aria-hidden
      title="Stripe invoice"
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-md bg-white shadow-[inset_0_0_0_1px_rgba(0,0,0,0.06)]",
        size === "sm" ? "size-6" : "size-7",
        className,
      )}
    >
      <FaStripeS className={cn("text-[#635BFF]", size === "sm" ? "size-3" : "size-3.5")} />
    </span>
  );
}
