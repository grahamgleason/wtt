"use client";

import { cn } from "@/lib/utils";

const BANDS = [
  { label: "Despair", to: 15 },
  { label: "Cautious Disbelief", to: 35 },
  { label: "Hope", to: 55 },
  { label: "Pure Euphoria", to: 78 },
  { label: "Overleveraged Delusion", to: 100 },
];

/**
 * Semicircular Fear & Greed gauge. The arc is a single stroked path with a
 * dash-offset fill, so the reading is legible at a glance without a chart lib.
 */
export function MarketGauge({
  value,
  tone,
  classification,
  className,
}: {
  value: number;
  tone: string;
  classification: string;
  className?: string;
}) {
  const clamped = Math.min(100, Math.max(0, value));
  // Half-circle of radius 80 => arc length = pi * 80.
  const arcLength = Math.PI * 80;
  const filled = (clamped / 100) * arcLength;
  // The needle's rest position points straight up (=50). Sweep it across the
  // half-circle: 0 -> -90deg (hard left), 100 -> +90deg (hard right).
  const angle = -90 + (clamped / 100) * 180;

  const activeBand =
    BANDS.find((b) => clamped <= b.to)?.label ?? BANDS[BANDS.length - 1].label;

  return (
    <div className={cn("flex flex-col items-center", className)}>
      <svg viewBox="0 0 200 116" className="w-full max-w-[280px]" role="img"
        aria-label={`Fear and Greed index ${clamped} out of 100, ${classification}`}>
        <defs>
          <linearGradient id="gauge-gradient" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="var(--bear)" />
            <stop offset="45%" stopColor="var(--crab)" />
            <stop offset="100%" stopColor="var(--bull)" />
          </linearGradient>
        </defs>

        <path
          d="M 20 100 A 80 80 0 0 1 180 100"
          fill="none"
          stroke="var(--muted)"
          strokeWidth="14"
          strokeLinecap="round"
        />
        <path
          d="M 20 100 A 80 80 0 0 1 180 100"
          fill="none"
          stroke="url(#gauge-gradient)"
          strokeWidth="14"
          strokeLinecap="round"
          strokeDasharray={`${filled} ${arcLength}`}
          className="transition-[stroke-dasharray] duration-700 ease-out"
        />

        <g transform={`rotate(${angle} 100 100)`}>
          <line
            x1="100"
            y1="100"
            x2="100"
            y2="34"
            stroke="var(--foreground)"
            strokeWidth="2.5"
            strokeLinecap="round"
            className="transition-transform duration-700 ease-out"
          />
        </g>
        <circle cx="100" cy="100" r="6" fill="var(--foreground)" />
      </svg>

      <div className="-mt-4 text-center">
        <div className="font-mono text-4xl font-semibold tabular-nums">
          {clamped}
        </div>
        <div className="text-muted-foreground text-xs tracking-wide uppercase">
          {classification}
        </div>
        <div className="mt-2 text-sm font-medium">{tone}</div>
        {tone !== activeBand ? (
          <div className="text-muted-foreground mt-0.5 text-xs">
            band: {activeBand}
          </div>
        ) : null}
      </div>
    </div>
  );
}
