"use client";

/** Doppel-Schieberegler (von–bis) aus zwei überlagerten Range-Inputs */
export function RangeSlider({
  min,
  max,
  step = 1,
  value,
  onChange,
  format = (v) => String(v),
  label,
}: {
  min: number;
  max: number;
  step?: number;
  value: [number, number];
  onChange: (v: [number, number]) => void;
  format?: (v: number, edge: "min" | "max") => string;
  label: string;
}) {
  const [a, b] = value;
  const pct = (v: number) => ((v - min) / (max - min)) * 100;
  return (
    <div>
      <div className="mb-2 flex justify-between text-sm font-semibold">
        <span>{format(a, "min")}</span>
        <span>{format(b, "max")}</span>
      </div>
      <div className="range-dual relative h-6">
        <div className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-line" />
        <div className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-magenta" style={{ left: `${pct(a)}%`, right: `${100 - pct(b)}%` }} />
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={a}
          aria-label={`${label} von`}
          onChange={(e) => onChange([Math.min(Number(e.target.value), b - step), b])}
        />
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={b}
          aria-label={`${label} bis`}
          onChange={(e) => onChange([a, Math.max(Number(e.target.value), a + step)])}
        />
      </div>
    </div>
  );
}
