import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { ArrowUpRight } from "lucide-react";
import { SiteHeader } from "../components/SiteHeader";
import { ProductCard } from "../components/ProductCard";
import { ReviewsSection } from "../components/ReviewsSection";
import { RatingSummary } from "../components/StarRating";
import { ratingsQuery } from "../lib/reviews";
import { SIZES, inr, productsQuery } from "../lib/products";
import { addProductToCart, cartQuery } from "../lib/cart";
import { SizeFitGuide } from "../components/SizeFitGuide";

export const Route = createFileRoute("/product/$slug")({
  loader: async ({ context, params }) => {
    const all = await context.queryClient.ensureQueryData(productsQuery);
    const p = all.find((x) => x.slug === params.slug);
    if (!p) throw notFound();
    return { name: p.name, description: p.description };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: `${loaderData?.name || "Product"} — Dream Fusion` },
      {
        name: "description",
        content: loaderData?.description || "Discover oversized graphic tees from Dream Fusion.",
      },
      { property: "og:title", content: `${loaderData?.name || "Product"} — Dream Fusion` },
      {
        property: "og:description",
        content: loaderData?.description || "Discover oversized graphic tees from Dream Fusion.",
      },
      { property: "og:type", content: "product" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  errorComponent: () => <p className="p-10 text-center">Couldn't load this product.</p>,
  notFoundComponent: () => (
    <div className="p-20 text-center">
      <p>Product not found.</p>
      <Link to="/shop" className="underline">
        Back to shop
      </Link>
    </div>
  ),
  component: ProductPage,
});

function ProductPage() {
  const { slug } = Route.useParams();
  const { data: products } = useSuspenseQuery(productsQuery);
  const qc = useQueryClient();
  const p = products.find((x) => x.slug === slug)!;
  const [size, setSize] = useState<string>();
  const [status, setStatus] = useState<"idle" | "saving" | "added" | "signin" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const family = p.name.split(" ")[0];
  const variants = products.filter((x) => x.name.split(" ")[0] === family && x.slug !== p.slug);
  // Only suggest pieces from the same category so tees, jackets and hoodies stay in their own sections.
  const related = products.filter((x) => x.slug !== p.slug && x.category === p.category).slice(0, 4);
  const ratings = useQuery(ratingsQuery);

  async function addToBag() {
    if (!size) return;
    setStatus("saving");
    setErrorMessage("");
    try {
      const userId = await addProductToCart(p.id, size);
      if (!userId) {
        setStatus("signin");
        return;
      }
      await qc.invalidateQueries({ queryKey: cartQuery(userId).queryKey });
      setStatus("added");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Couldn't add to bag. Please try again.",
      );
      setStatus("error");
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="df-grid border-b border-border">
        <div className="mx-auto grid max-w-[1500px] gap-5 px-4 py-6 md:px-8 md:py-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(380px,0.9fr)] lg:gap-8 lg:px-12">
          <div>
            <div className="relative aspect-[4/4.4] overflow-hidden border border-border bg-card md:aspect-[4/4.1]">
              <img
                src={p.image_url}
                alt={p.name}
                className="size-full object-cover"
                fetchPriority="high"
              />
              <span className="absolute left-3 top-3 border border-foreground/30 bg-background/80 px-3 py-2 text-[9px] font-bold uppercase tracking-[0.16em] backdrop-blur">
                {p.tag || "Limited edition"}
              </span>
              <span className="absolute bottom-3 right-3 bg-brand px-3 py-2 text-[9px] font-bold uppercase tracking-wider text-accent-foreground">
                {p.tag || "Archive 07"}
              </span>
            </div>
            {variants.length > 0 && (
              <div className="mt-3">
                <p className="mb-2 text-[9px] font-bold uppercase tracking-[0.2em] text-muted-foreground">
                  Other colorways
                </p>
                <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
                  {variants.slice(0, 5).map((variant) => (
                    <Link
                      key={variant.slug}
                      to="/product/$slug"
                      params={{ slug: variant.slug }}
                      className="group relative aspect-square overflow-hidden border border-border hover:border-brand"
                      aria-label={`View ${variant.color} colorway`}
                    >
                      <img
                        src={variant.image_url}
                        alt={variant.name}
                        loading="lazy"
                        className="size-full object-cover transition-transform group-hover:scale-105"
                      />
                      <span className="absolute inset-x-0 bottom-0 bg-background/85 px-1 py-1 text-center text-[8px] uppercase">
                        {variant.color}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          <section className="df-panel h-fit p-5 md:p-7 lg:sticky lg:top-24">
            <Link
              to="/shop"
              className="text-[9px] font-bold uppercase tracking-[0.2em] text-muted-foreground hover:text-brand"
            >
              Archive / {p.category}
            </Link>
            <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
              <h1 className="max-w-xl font-display text-4xl uppercase leading-[0.9] md:text-6xl">
                {p.name}
              </h1>
              <span
                className={`mt-1 border px-2 py-1 text-[8px] font-bold uppercase tracking-wider ${
                  p.stock > 0
                    ? "border-brand/50 text-brand"
                    : "border-destructive/50 text-destructive"
                }`}
              >
                {p.stock > 0 ? (p.stock < 15 ? `Only ${p.stock} left` : "In stock") : "Sold out"}
              </span>
            </div>
            <a href="#reviews" className="mt-4 inline-block">
              <RatingSummary stat={ratings.data?.[p.id]} starClassName="size-4" />
            </a>
            <p className="mt-4 flex flex-wrap items-center gap-3">
              <b className="font-display text-3xl">{inr(p.price)}</b>
              {p.mrp > p.price && (
                <>
                  <s className="text-sm text-muted-foreground">{inr(p.mrp)}</s>
                  <span className="bg-brand px-2 py-1 text-[9px] font-bold uppercase text-accent-foreground">
                    Save {Math.round((1 - p.price / p.mrp) * 100)}%
                  </span>
                </>
              )}
            </p>

            {p.color && (
              <div className="mt-7">
                <h2 className="text-[9px] font-bold uppercase tracking-[0.18em]">
                  Color / <span className="text-muted-foreground">{p.color}</span>
                </h2>
                <div className="mt-3 flex flex-wrap gap-2">
                  <span className="border border-brand px-3 py-2 text-[9px] font-bold uppercase text-brand">
                    {p.color}
                  </span>
                  {variants.map((variant) => (
                    <Link
                      key={variant.slug}
                      to="/product/$slug"
                      params={{ slug: variant.slug }}
                      className="border border-border px-3 py-2 text-[9px] font-bold uppercase text-muted-foreground hover:border-foreground hover:text-foreground"
                    >
                      {variant.color}
                    </Link>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-7 flex items-center justify-between gap-3">
              <h2 className="text-[9px] font-bold uppercase tracking-[0.18em]">Select size</h2>
              <a href="#size-guide" className="text-[9px] font-bold uppercase text-brand underline">
                Find your fit
              </a>
            </div>
            <div className="mt-3 grid grid-cols-4 gap-2">
              {SIZES.map((availableSize) => {
                const available = p.sizes.includes(availableSize);
                return (
                  <button
                    key={availableSize}
                    type="button"
                    disabled={!available || p.stock <= 0}
                    aria-pressed={size === availableSize}
                    onClick={() => {
                      setSize(availableSize);
                      setStatus("idle");
                    }}
                    className={`h-12 border text-xs font-bold uppercase transition-colors ${
                      size === availableSize
                        ? "border-brand bg-brand text-accent-foreground"
                        : available
                          ? "border-border hover:border-brand"
                          : "cursor-not-allowed border-border/50 text-muted-foreground/40 line-through"
                    }`}
                  >
                    {availableSize}
                  </button>
                );
              })}
            </div>

            <div id="size-guide" className="mt-5 scroll-mt-24">
              <SizeFitGuide
                availableSizes={p.sizes}
                onSelectSize={(recommended) => {
                  setSize(recommended);
                  setStatus("idle");
                }}
              />
            </div>

            <button
              type="button"
              disabled={!size || status === "saving" || status === "added" || p.stock === 0}
              onClick={addToBag}
              className="mt-5 flex h-12 w-full items-center justify-center gap-2 bg-brand px-4 text-[10px] font-bold uppercase tracking-[0.16em] text-accent-foreground transition-colors hover:bg-brand/90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {status === "added"
                ? "Added to bag ✓"
                : status === "saving"
                  ? "Adding to bag…"
                  : p.stock === 0
                    ? "Sold out"
                    : size
                      ? "Add to bag"
                      : "Select a size"}
              <ArrowUpRight className="size-4" />
            </button>
            {status === "signin" && (
              <p className="mt-3 text-xs">
                <Link to="/login" className="font-bold text-brand underline">
                  Sign in
                </Link>{" "}
                to add items to your bag.
              </p>
            )}
            {status === "error" && (
              <p role="alert" className="mt-3 text-xs text-destructive">
                {errorMessage}
              </p>
            )}

            <p className="mt-5 border-t border-border pt-4 text-xs leading-relaxed text-muted-foreground">
              {p.description}
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2 text-[8px] font-semibold uppercase tracking-wider text-muted-foreground">
              <span className="border border-border p-2">Free shipping over ₹999</span>
              <span className="border border-border p-2">Easy 7-day returns</span>
            </div>
          </section>
        </div>
      </main>
      <ReviewsSection productId={p.id} />
      {related.length > 0 && (
        <section className="mx-auto max-w-[1500px] px-4 py-12 md:px-8 md:py-16 lg:px-12">
          <p className="mb-3 text-[9px] font-bold uppercase tracking-[0.22em] text-brand">
            Keep the rotation going
          </p>
          <h2 className="mb-6 font-display text-4xl uppercase md:text-5xl">
            You may also like<span className="text-brand"> //</span>
          </h2>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 lg:grid-cols-4">
            {related.map((relatedProduct) => (
              <ProductCard key={relatedProduct.slug} p={relatedProduct} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
