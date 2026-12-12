import { Star } from "lucide-react";

/** Read-only star row. `value` can be fractional (for example 4.5) and is rounded to the nearest half star. */
export function Stars({ value, className = "size-3.5" }: { value: number; className?: string }) {
  const rounded = Math.round(value * 2) / 2;
  return (
    <span className="inline-flex items-center gap-0.5 text-brand" aria-hidden="true">
      {[1, 2, 3, 4, 5].map((n) => {
        const fill = rounded >= n ? 100 : rounded >= n - 0.5 ? 50 : 0;
        return (
          <span key={n} className="relative inline-block">
            <Star className={`${className} text-muted-foreground/40`} />
            {fill > 0 && (
              <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill}%` }}>
                <Star className={`${className} fill-current`} />
              </span>
            )}
          </span>
        );
      })}
    </span>
  );
}

/** Average stars plus "(count)" for product cards and the product page. */
export function RatingSummary({
  stat,
  className = "",
  starClassName,
}: {
  stat?: { avg: number; count: number };
  className?: string;
  starClassName?: string;
}) {
  if (!stat || stat.count === 0) {
    return (
      <p className={`text-[8px] uppercase tracking-wider text-muted-foreground ${className}`}>
        No reviews yet
      </p>
    );
  }
  return (
    <p
      className={`flex items-center gap-1.5 text-[9px] font-semibold ${className}`}
      aria-label={`Rated ${stat.avg.toFixed(1)} out of 5 from ${stat.count} ${stat.count === 1 ? "review" : "reviews"}`}
    >
      <Stars value={stat.avg} className={starClassName} />
      <span>{stat.avg.toFixed(1)}</span>
      <span className="text-muted-foreground">({stat.count})</span>
    </p>
  );
}
