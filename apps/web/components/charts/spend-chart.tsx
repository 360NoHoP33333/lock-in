import { cn } from "@/lib/cn";

export interface SpendPoint {
  label: string;
  value: number;
}

export interface SpendChartProps {
  points: readonly SpendPoint[];
  height?: number;
  className?: string;
  ariaLabel: string;
}

/**
 * A quiet area chart: 1.5px line, gradient fill to zero, horizontal grid only.
 * Values arrive in display units; no money arithmetic happens in a chart.
 */
export function SpendChart({ points, height = 200, className, ariaLabel }: SpendChartProps) {
  if (points.length < 2) return null;

  const width = 760;
  const padding = { top: 12, right: 8, bottom: 22, left: 44 };
  const innerWidth = width - padding.left - padding.right;
  const innerHeight = height - padding.top - padding.bottom;

  const max = Math.max(...points.map((point) => point.value));
  const min = Math.min(...points.map((point) => point.value), 0);
  const span = max - min || 1;
  const step = innerWidth / (points.length - 1);

  const x = (index: number) => padding.left + index * step;
  const y = (value: number) => padding.top + innerHeight - ((value - min) / span) * innerHeight;

  const line = points
    .map((point, index) => `${index === 0 ? "M" : "L"}${x(index).toFixed(2)},${y(point.value).toFixed(2)}`)
    .join(" ");
  const area = `${line} L${x(points.length - 1).toFixed(2)},${(padding.top + innerHeight).toFixed(2)} L${padding.left},${(padding.top + innerHeight).toFixed(2)} Z`;

  const ticks = [0, 0.25, 0.5, 0.75, 1];
  const labelEvery = Math.ceil(points.length / 6);

  return (
    <figure className={cn("w-full", className)}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full"
        role="img"
        aria-label={ariaLabel}
      >
        <defs>
          <linearGradient id="spend-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--brand)" stopOpacity="0.22" />
            <stop offset="100%" stopColor="var(--brand)" stopOpacity="0" />
          </linearGradient>
        </defs>

        {ticks.map((tick) => {
          const value = min + span * (1 - tick);
          const lineY = padding.top + innerHeight * tick;
          return (
            <g key={tick}>
              <line
                x1={padding.left}
                x2={width - padding.right}
                y1={lineY}
                y2={lineY}
                stroke="var(--border-hairline)"
                strokeWidth="1"
              />
              <text
                x={padding.left - 8}
                y={lineY + 3}
                textAnchor="end"
                className="fill-[var(--fg-subtle)]"
                fontSize="10"
                fontVariant="tabular-nums"
              >
                {Math.round(value / 1000)}k
              </text>
            </g>
          );
        })}

        <path d={area} fill="url(#spend-fill)" />
        <path d={line} fill="none" stroke="var(--brand)" strokeWidth="1.5" strokeLinejoin="round" />

        {points.map((point, index) =>
          index % labelEvery === 0 || index === points.length - 1 ? (
            <text
              key={point.label}
              x={x(index)}
              y={height - 6}
              textAnchor={index === 0 ? "start" : index === points.length - 1 ? "end" : "middle"}
              className="fill-[var(--fg-subtle)]"
              fontSize="10"
            >
              {point.label}
            </text>
          ) : null,
        )}
      </svg>
    </figure>
  );
}
