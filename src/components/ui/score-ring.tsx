"use client";

import { cn } from "@/lib/utils";

// Circular score indicator (0–100) in brand colors.
export function ScoreRing({
  score,
  size = 96,
  label,
  className,
}: {
  score: number;
  size?: number;
  label?: string;
  className?: string;
}) {
  const stroke = size >= 80 ? 8 : 6;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, score));
  const color =
    clamped >= 70 ? "var(--color-success)" : clamped >= 45 ? "var(--color-gold)" : "var(--color-error)";

  return (
    <div className={cn("flex flex-col items-center gap-2", className)}>
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="rgba(0,0,0,0.07)"
            strokeWidth={stroke}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - clamped / 100)}
            style={{ transition: "stroke-dashoffset 0.6s ease" }}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span
            className="font-bold text-charcoal"
            style={{ fontSize: size / 3.4 }}
          >
            {Math.round(clamped)}
          </span>
        </div>
      </div>
      {label && <span className="text-xs font-medium text-muted">{label}</span>}
    </div>
  );
}
