import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Ruler, Shirt } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { SIZES } from "@/lib/products";
import { recommendSize } from "@/lib/size-fit";

const FITS = ["Relaxed", "Oversized", "Ultra-boxy"] as const;

export function SizeFitGuide({
  availableSizes = SIZES,
  onSelectSize,
}: {
  availableSizes?: readonly string[];
  onSelectSize?: (size: string) => void;
}) {
  const [height, setHeight] = useState(172);
  const [weight, setWeight] = useState(68);
  const [fit, setFit] = useState<(typeof FITS)[number]>("Oversized");
  const recommended = recommendSize(height, weight, fit, availableSizes);

  return (
    <section className="df-panel p-5 md:p-7">
      <div className="flex items-start gap-4">
        <div className="flex size-11 shrink-0 items-center justify-center border border-brand/40 text-brand">
          <Ruler className="size-5" />
        </div>
        <div>
          <p className="text-[9px] font-bold uppercase tracking-[0.24em] text-brand">
            Find your streetwear fit
          </p>
          <h2 className="mt-1 font-display text-2xl uppercase leading-none md:text-3xl">
            Size & silhouette guide
          </h2>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(240px,0.75fr)] lg:items-end">
        <div className="grid gap-5 sm:grid-cols-2">
          <label className="block text-[10px] font-semibold uppercase tracking-wider">
            Height <span className="ml-1 text-brand">{height} cm</span>
            <input
              aria-label="Height in centimeters"
              type="range"
              min="150"
              max="195"
              value={height}
              onChange={(event) => setHeight(Number(event.target.value))}
              className="mt-3 block w-full accent-[var(--brand)]"
            />
            <span className="mt-1 flex justify-between text-[9px] text-muted-foreground">
              <span>150 cm</span>
              <span>195 cm</span>
            </span>
          </label>
          <label className="block text-[10px] font-semibold uppercase tracking-wider">
            Weight <span className="ml-1 text-brand">{weight} kg</span>
            <input
              aria-label="Weight in kilograms"
              type="range"
              min="45"
              max="105"
              value={weight}
              onChange={(event) => setWeight(Number(event.target.value))}
              className="mt-3 block w-full accent-[var(--brand)]"
            />
            <span className="mt-1 flex justify-between text-[9px] text-muted-foreground">
              <span>45 kg</span>
              <span>105 kg</span>
            </span>
          </label>
          <div className="sm:col-span-2">
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider">
              Preferred silhouette
            </p>
            <div className="flex flex-wrap gap-2">
              {FITS.map((preference) => (
                <button
                  key={preference}
                  type="button"
                  aria-pressed={fit === preference}
                  onClick={() => setFit(preference)}
                  className={`border px-3 py-2 text-[9px] font-bold uppercase tracking-wider transition-colors ${
                    fit === preference
                      ? "border-brand bg-brand text-accent-foreground"
                      : "border-border text-muted-foreground hover:border-foreground/50 hover:text-foreground"
                  }`}
                >
                  {preference}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="border border-border bg-background/70 p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">
                Recommended starting size
              </p>
              <p className="mt-1 font-display text-4xl uppercase text-brand">
                {recommended ?? "—"}
              </p>
            </div>
            <Shirt className="size-10 text-muted-foreground/50" />
          </div>
          {recommended && onSelectSize ? (
            <Button
              type="button"
              onClick={() => onSelectSize(recommended)}
              className="mt-3 h-10 w-full bg-brand text-[10px] font-bold uppercase text-accent-foreground hover:bg-brand/90"
            >
              Use this size <ArrowUpRight />
            </Button>
          ) : recommended ? (
            <Button
              asChild
              className="mt-3 h-10 w-full bg-brand text-[10px] font-bold uppercase text-accent-foreground hover:bg-brand/90"
            >
              <Link to="/shop">
                Explore the rotation <ArrowUpRight />
              </Link>
            </Button>
          ) : (
            <p className="mt-3 text-[9px] font-semibold uppercase text-muted-foreground">
              No sizes currently available.
            </p>
          )}
          <p className="mt-3 text-[9px] leading-relaxed text-muted-foreground">
            A starting point for our oversized fit. If you prefer a closer fit, size down.
          </p>
        </div>
      </div>
    </section>
  );
}
