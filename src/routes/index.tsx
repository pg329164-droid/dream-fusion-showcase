import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { SiteHeader } from "../components/SiteHeader";
import { ProductCard } from "../components/ProductCard";
import { useSuspenseQuery } from "@tanstack/react-query";
import { matchesCategory, productsQuery, type Product, type ShopCategory } from "../lib/products";
import { settingsQuery } from "../lib/settings";
import { CollectionBanner } from "../components/CollectionBanner";
import { CollectionEditorial } from "../components/CollectionEditorial";
import { Button } from "@/components/ui/button";
import { ArrowUpRight } from "lucide-react";
import { SizeFitGuide } from "../components/SizeFitGuide";
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dream Fusion — Oversized Graphic Tees & Streetwear" },
      { name: "description", content: "Shop oversized graphic t-shirts and new streetwear drops." },
      { property: "og:title", content: "Dream Fusion — Oversized Graphic Tees & Streetwear" },
      {
        property: "og:description",
        content: "Shop oversized graphic t-shirts and new streetwear drops.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(productsQuery),
      context.queryClient.ensureQueryData(settingsQuery),
    ]),
  component: Index,
});

function HomeRail({
  id,
  eyebrow,
  title,
  items,
  links,
}: {
  id: string;
  eyebrow: string;
  title: string;
  items: Product[];
  links: readonly (readonly [ShopCategory, string])[];
}) {
  if (items.length === 0) return null;
  return (
    <section id={id} className="border-b border-border bg-background">
      <div className="mx-auto max-w-[1600px] px-4 py-12 md:px-8 md:py-16 lg:px-12">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <p className="mb-3 text-[9px] font-bold uppercase tracking-[0.25em] text-brand">
              {eyebrow} / {items.length} {items.length === 1 ? "piece" : "pieces"}
            </p>
            <h2 className="break-words font-display text-4xl uppercase leading-none md:text-6xl">
              {title}
              <span className="text-brand"> //</span>
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {links.map(([category, label]) => (
              <Button
                key={category}
                asChild
                variant="outline"
                className="h-10 border-foreground/30 bg-transparent px-4 text-[10px] font-bold uppercase tracking-wider hover:border-brand hover:bg-brand hover:text-accent-foreground"
              >
                <Link to="/shop" search={{ category }}>
                  {label} <ArrowUpRight />
                </Link>
              </Button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 lg:grid-cols-4">
          {items.slice(0, 8).map((p) => (
            <ProductCard key={p.slug} p={p} />
          ))}
        </div>
      </div>
    </section>
  );
}

function Index() {
  const navigate = useNavigate();
  const { data: products } = useSuspenseQuery(productsQuery);
  const { data: t } = useSuspenseQuery(settingsQuery);
  // Each section lists exactly the products the admin ticked that section for.
  const tees = products.filter((p) => matchesCategory(p, "tees"));
  const winter = products.filter((p) => matchesCategory(p, "winter"));
  const newDrops = products.filter((p) => matchesCategory(p, "new-drops"));
  const showTees = tees.length > 0 || (winter.length === 0 && newDrops.length === 0);
  const offers = t.offer_bar
    .split("|")
    .map((x) => x.trim())
    .filter(Boolean);
  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="overflow-hidden bg-brand py-2 text-accent-foreground">
        <div className="animate-marquee flex w-max gap-12 whitespace-nowrap text-xs font-bold uppercase">
          {Array.from({ length: 2 }).flatMap((_, k) =>
            offers.map((t) => <span key={k + t}>★ {t}</span>),
          )}
        </div>
      </div>
      <SiteHeader />

      <CollectionBanner settings={t} />

      <HomeRail
        id="new-drops"
        eyebrow="Fresh off the press"
        title="New drops"
        items={newDrops}
        links={[["new-drops", "View all"]]}
      />

      {showTees && (
      <section id="shop" className="df-grid border-b border-border">
        <div className="mx-auto max-w-[1600px] px-4 py-12 md:px-8 md:py-16 lg:px-12">
          <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
            <div className="min-w-0">
              <p className="mb-3 text-[9px] font-bold uppercase tracking-[0.25em] text-brand">
                Product rotation / {tees.length} pieces
              </p>
              <h2 className="break-words font-display text-4xl uppercase leading-none md:text-6xl">
                {t.section_title}
                <span className="text-brand"> //</span>
              </h2>
            </div>
            <Button
              asChild
              variant="outline"
              className="h-10 border-foreground/30 bg-transparent px-4 text-[10px] font-bold uppercase tracking-wider hover:border-brand hover:bg-brand hover:text-accent-foreground"
            >
              <Link to="/shop" search={{ category: "tees" }}>
                View archive <ArrowUpRight />
              </Link>
            </Button>
          </div>
          {tees.length ? (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 lg:grid-cols-4">
              {tees.slice(0, 8).map((p) => (
                <ProductCard key={p.slug} p={p} />
              ))}
            </div>
          ) : (
            <div className="df-panel flex min-h-48 flex-col items-start justify-center p-6 md:p-10">
              <p className="text-[9px] font-bold uppercase tracking-[0.24em] text-brand">
                Drop 07 / Archive loading
              </p>
              <h3 className="mt-3 font-display text-3xl uppercase md:text-4xl">
                The next rotation starts here.
              </h3>
              <p className="mt-2 max-w-lg text-sm text-muted-foreground">
                New pieces are being prepared. Check back soon or explore the full archive.
              </p>
              <Button
                asChild
                className="mt-5 h-10 bg-brand px-4 text-[10px] font-bold uppercase text-accent-foreground hover:bg-brand/90"
              >
                <Link to="/shop">
                  Explore the archive <ArrowUpRight />
                </Link>
              </Button>
            </div>
          )}
        </div>
      </section>
      )}

      <HomeRail
        id="winter"
        eyebrow="Winter drop"
        title="Winter"
        items={winter}
        links={[
          ["jackets", "Jackets"],
          ["hoodies", "Hoodies"],
          ["winter", "All winter"],
        ]}
      />

      <section className="mx-auto max-w-[1600px] px-4 py-8 md:px-8 md:py-12 lg:px-12">
        <SizeFitGuide onSelectSize={(size) => navigate({ to: "/shop", search: { size } })} />
      </section>

      <CollectionEditorial products={products} />

      <section className="df-grid border-y border-border bg-background px-5 py-14 md:px-12 md:py-20">
        <div className="mx-auto grid max-w-[1504px] items-end gap-6 md:grid-cols-[minmax(0,1fr)_auto]">
          <div className="min-w-0">
            <p className="mb-4 text-[9px] font-bold uppercase tracking-[0.25em] text-brand">
              {t.brand_name} / Community
            </p>
            <h2 className="break-words font-display text-4xl uppercase leading-none md:text-7xl">
              {t.crew_title}
            </h2>
            <p className="mt-4 max-w-lg text-sm text-muted-foreground">{t.crew_text}</p>
          </div>
          <Button
            asChild
            className="h-12 w-fit bg-brand px-6 text-xs font-bold uppercase tracking-wider text-accent-foreground hover:bg-brand/90"
          >
            <Link to="/signup">
              Join the crew <ArrowUpRight />
            </Link>
          </Button>
        </div>
      </section>
      <footer className="border-t border-border px-4 py-8 text-center text-[10px] uppercase tracking-wider text-muted-foreground">
        {t.footer_text}
      </footer>
    </div>
  );
}
