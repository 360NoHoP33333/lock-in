import { cn } from "@/lib/cn";

export interface SparklineProps {
  values: readonly number[];
  className?: string;
  width?: number;
  height?: number;
  tone?: "brand" | "accent" | "danger";
}

const STROKE: Record<NonNullable<SparklineProps["tone"]>, string> = {
  brand: "var(--brand)",
  accent: "var(--accent)",
  danger: "var(--danger)",
};

/**
 * Geometry only: values are already in display units. No money arithmetic
 * happens here — see money.ts for the rule.
 */
export function Sparkline({
  values,
  className,
  width = 96,
  height = 28,
  tone = "brand",
}: SparklineProps) {
  if (values.length < 2) return null;

  const max = Math.max(...values);
  const min = Math.min(...values);
  const span = max - min || 1;
  const step = width / (values.length - 1);

  const points = values.map((value, index) => {
    const x = index * step;
    const y = height - ((value - min) / span) * (height - 2) - 1;
    return `${x.toFixed(2)},${y.toFixed(2)}`;
  });

  const id = `spark-${tone}`;

  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${width} ${height}`}
      className={cn("h-7 w-24 overflow-visible", className)}
      fill="none"
    >
      <polyline
        points={points.join(" ")}
        stroke={STROKE[tone]}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={STROKE[tone]} stopOpacity="0.22" />
          <stop offset="100%" stopColor={STROKE[tone]} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon
        points={`0,${height} ${points.join(" ")} ${width},${height}`}
        fill={`url(#${id})`}
      />
    </svg>
  );
}
