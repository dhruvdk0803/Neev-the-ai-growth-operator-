import { cn } from "@/lib/utils";

// Neev logomark: an N built from foundation blocks. Legible at 16px.
export function NeevMark({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden
    >
      <rect x="2" y="2" width="8" height="28" rx="2" fill="currentColor" />
      <rect x="22" y="2" width="8" height="28" rx="2" fill="currentColor" />
      <rect x="9" y="6" width="7" height="7" rx="1.5" fill="currentColor" opacity="0.85" />
      <rect x="13" y="13" width="7" height="7" rx="1.5" fill="currentColor" opacity="0.7" />
      <rect x="16" y="20" width="7" height="7" rx="1.5" fill="currentColor" opacity="0.85" />
    </svg>
  );
}

export function NeevLogo({
  className,
  markClassName,
  dark = false,
}: {
  className?: string;
  markClassName?: string;
  dark?: boolean;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <NeevMark
        size={26}
        className={cn(dark ? "text-white" : "text-charcoal", markClassName)}
      />
      <span
        className={cn(
          "text-lg font-black tracking-tight",
          dark ? "text-white" : "text-charcoal"
        )}
      >
        NEEV
      </span>
    </span>
  );
}
