import hero from "@/assets/hero.jpg";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, ArrowDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Settings } from "@/lib/settings";

export function CollectionBanner({
  settings,
  compact = false,
}: {
  settings: Settings;
  compact?: boolean;
}) {
  return (
    <section
      className={`df-grid relative isolate overflow-hidden border-b border-border bg-background text-foreground ${
        compact ? "min-h-[300px] md:min-h-[380px]" : "min-h-[570px] md:min-h-[min(760px,82svh)]"
      }`}
    >
      <img
        src={settings.hero_image || hero}
        alt={`${settings.brand_name} oversized streetwear collection`}
        decoding="async"
        fetchPriority="high"
        className={`absolute inset-y-0 right-0 h-full object-cover ${
          compact
            ? "w-full object-[center_35%] opacity-70 md:w-[72%] md:opacity-90"
            : "w-full object-[center_24%] opacity-90 md:w-[72%] md:object-[center_30%] md:opacity-100"
        }`}
      />
      <div className="absolute inset-0 bg-gradient-to-r from-background/90 via-background/40 to-transparent md:via-background/20" />
      <div className="absolute inset-0 bg-gradient-to-t from-background/70 via-transparent to-transparent" />
      {compact ? (
        <div className="relative mx-auto flex min-h-[300px] max-w-[1600px] flex-col justify-end px-5 pb-12 pt-20 md:min-h-[380px] md:px-12 md:pb-14">
          <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.3em] text-brand">
            {settings.hero_badge} / Archive 07
          </p>
          <h1 className="max-w-4xl font-display text-5xl uppercase leading-[0.9] sm:text-6xl md:text-8xl">
            {settings.section_title}
            <span className="text-brand"> //</span>
          </h1>
          <p className="mt-4 max-w-xl text-xs uppercase tracking-[0.14em] text-muted-foreground">
            The current rotation / Heavyweight silhouettes for the unfiltered
          </p>
        </div>
      ) : (
        <>
          <div className="relative mx-auto flex min-h-[570px] max-w-[1600px] items-center px-5 pb-20 pt-24 md:min-h-[min(760px,82svh)] md:px-12 md:pb-24">
            <div className="max-w-3xl">
              <p className="mb-6 flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.28em] text-brand md:text-xs">
                <span className="size-2 bg-brand shadow-[0_0_16px_var(--brand)]" />
                {settings.hero_badge}
              </p>
              <h1 className="max-w-4xl font-display text-[clamp(4rem,11vw,10rem)] uppercase leading-[0.88] tracking-[-0.04em]">
                {settings.hero_title.split(" ").map((word, index) => (
                  <span key={`${word}-${index}`} className="block">
                    {word}
                  </span>
                ))}
              </h1>
              <p className="mt-6 max-w-md text-sm font-semibold uppercase tracking-[0.12em] text-foreground/75 md:text-base">
                Heavyweight silhouettes for the unfiltered
              </p>
              <Button
                asChild
                className="mt-8 h-12 bg-brand px-6 text-xs font-bold uppercase tracking-wider text-accent-foreground shadow-[0_0_28px_oklch(0.91_0.24_125_/_0.16)] hover:bg-brand/90"
              >
                <Link to="/shop">
                  {settings.hero_button} <ArrowUpRight />
                </Link>
              </Button>
            </div>
          </div>
          <div className="absolute inset-x-0 bottom-0 flex items-center justify-between border-t border-foreground/15 bg-background/40 px-5 py-3 text-[9px] font-semibold uppercase tracking-[0.18em] text-muted-foreground backdrop-blur md:px-12">
            <span>Graphic essentials / oversized silhouettes</span>
            <ArrowDown className="size-4 shrink-0 text-brand" />
          </div>
        </>
      )}
    </section>
  );
}
