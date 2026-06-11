import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium",
  {
    variants: {
      variant: {
        default: "bg-black/[0.06] text-charcoal",
        terracotta: "bg-terracotta-soft text-terracotta",
        gold: "bg-gold/25 text-[#8a6a2e]",
        success: "bg-success/15 text-success",
        error: "bg-error/12 text-error",
        outline: "border border-black/15 text-charcoal",
      },
    },
    defaultVariants: { variant: "default" },
  }
);

export function Badge({
  className,
  variant,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
