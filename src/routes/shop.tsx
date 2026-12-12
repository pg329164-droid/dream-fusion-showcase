import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteHeader } from "../components/SiteHeader";
import { ProductCard } from "../components/ProductCard";
import { CollectionBanner } from "../components/CollectionBanner";
import { Button } from "@/components/ui/button";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, SlidersHorizontal, X, Search } from "lucide-react";
import {
  CATEGORY_LABELS,
  COLORS,
  SHOP_CATEGORIES,
  SIZES,
  filterProducts,
  inr,
  productsQuery,
  type ShopCategory,
} from "../lib/products";
import { settingsQuery } from "../lib/settings";

type S = {
  size?: string;
  color?: string;
  maxPrice?: number;
  q?: string;
  category?: ShopCategory;
  tag?: string;
};
export const Route = createFileRoute("/shop")({
  validateSearch: (s: Record<string, unknown>): S => {
    const out: S = {};
    if (typeof s["size"] === "string") out.size = s["size"];
    if (typeof s["color"] === "string") out.color = s["color"];
    if (typeof s["tag"] === "string" && s["tag"].trim()) out.tag = s["tag"].trim();
    const category = SHOP_CATEGORIES.find((c) => c === s["category"]);
    if (category) out.category = category;
    if (typeof s["q"] === "string" && s["q"].trim()) out.q = s["q"].trim();
    const mp = Number(s["maxPrice"]);
    if (s["maxPrice"] != null && !Number.isNaN(mp)) out.maxPrice = mp;
    return out;
  },
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(productsQuery),
      context.queryClient.ensureQueryData(settingsQuery),
    ]),
  head: () => ({
    meta: [
      { title: "Shop Oversized Tees — Dream Fusion" },
      {
        name: "description",
        content:
          "Shop the Dream Fusion graphic tee collection. Find your fit by size, colour and price.",
      },
      { property: "og:title", content: "Shop Oversized Tees — Dream Fusion" },
      {
        property: "og:description",
        content:
          "Shop the Dream Fusion graphic tee collection. Find your fit by size, colour and price.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  errorComponent: () => <p className="p-10 text-center">Couldn't load products.</p>,
  notFoundComponent: () => <p className="p-10 text-center">Not found.</p>,
  component: Shop,
});
const PRICES = [999, 1199, 1499];
const swatch: Record<string, string> = {
  Black: "#111111",
  "Off-White": "#f1efe6",
  Olive: "#58603c",
  Charcoal: "#525252",
};
function Shop() {
  const f = Route.useSearch();
  const { data: products } = useSuspenseQuery(productsQuery);
  const { data: settings } = useSuspenseQuery(settingsQuery);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sort, setSort] = useState("featured");
  const [page, setPage] = useState(1);
  const nav = Route.useNavigate();
  const list = filterProducts(products, f).filter(
    (p) =>
      (!f.q || p.name.toLowerCase().includes(f.q.toLowerCase())) && (!f.tag || p.tag === f.tag),
  );
  if (sort === "price-low") list.sort((a, b) => a.price - b.price);
  if (sort === "price-high") list.sort((a, b) => b.price - a.price);
  if (sort === "name") list.sort((a, b) => a.name.localeCompare(b.name));
  const pageSize = 4;
  const pageCount = Math.max(1, Math.ceil(list.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pageProducts = list.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const availableTags = [...new Set(products.map((product) => product.tag.trim()).filter(Boolean))];
  const quickFilters: { label: string; search: S }[] = [
    { label: "All pieces", search: {} },
    ...availableTags.slice(0, 3).map((tag) => ({ label: tag, search: { tag } })),
    { label: "Oversized XL", search: { size: "XL" } },
    { label: "Under ₹999", search: { maxPrice: 999 } },
  ];
  useEffect(() => {
    setPage(1);
  }, [f.size, f.color, f.maxPrice, f.category, f.tag, f.q, sort]);
  const toggle =
    <K extends keyof S>(k: K, v: S[K]) =>
    () =>
      nav({
        to: ".",
        search: (prev) => {
          const next = { ...prev };
          if (prev[k] === v) delete next[k];
          else Object.assign(next, { [k]: v });
          return next;
        },
      });
  const activeCount =
    Number(Boolean(f.size)) +
    Number(Boolean(f.color)) +
    Number(f.maxPrice != null) +
    Number(Boolean(f.category)) +
    Number(Boolean(f.tag));
  const categoryLabel = f.category ? CATEGORY_LABELS[f.category] : null;
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <CollectionBanner settings={settings} compact />
      <main className="df-grid mx-auto max-w-[1600px] px-4 pb-16 md:px-8 lg:px-12">
        <div className="border-y border-border py-5">
          <div className="mb-4">
            <p className="mb-2 text-[9px] font-bold uppercase tracking-[0.24em] text-brand">
              Archive 07 / The current rotation
            </p>
            <h2 className="font-display text-3xl uppercase leading-none sm:text-4xl">
              Find your next uniform<span className="text-brand"> //</span>
            </h2>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button
              variant="ghost"
              className="h-10 border border-border px-3 text-[9px] font-bold uppercase tracking-wider hover:border-brand hover:bg-transparent"
              onClick={() => setFiltersOpen(!filtersOpen)}
              aria-expanded={filtersOpen}
              aria-controls="collection-filters"
            >
              <SlidersHorizontal />
              Filters{activeCount > 0 && ` (${activeCount})`}
            </Button>
            <div className="flex min-w-0 shrink-0 items-center gap-3 md:gap-6">
              <label className="sr-only" htmlFor="sort-products">
                Sort products
              </label>
              <select
                id="sort-products"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="max-w-40 border border-border bg-background px-3 py-2 text-[9px] font-bold uppercase tracking-wider outline-none focus:border-brand"
              >
                <option value="featured">Featured</option>
                <option value="price-low">Price: low to high</option>
                <option value="price-high">Price: high to low</option>
                <option value="name">Name: A–Z</option>
              </select>
              <span className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">
                {list.length} pieces
              </span>
            </div>
          </div>
          <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
            {quickFilters.map((item) => {
              const active =
                (item.label === "All pieces" &&
                  !f.size &&
                  !f.color &&
                  f.maxPrice == null &&
                  !f.category &&
                  !f.tag &&
                  !f.q) ||
                (item.search.tag && f.tag === item.search.tag) ||
                (item.search.size && f.size === item.search.size) ||
                (item.search.maxPrice != null && f.maxPrice === item.search.maxPrice);
              return (
                <Button
                  key={item.label}
                  asChild
                  size="sm"
                  variant="outline"
                  className={`shrink-0 rounded-none px-3 text-[8px] font-bold uppercase tracking-wider ${
                    active
                      ? "border-brand bg-brand text-accent-foreground hover:bg-brand/90"
                      : "border-border bg-transparent text-muted-foreground hover:border-foreground/50 hover:bg-transparent hover:text-foreground"
                  }`}
                >
                  <Link to="/shop" search={item.search}>
                    {item.label}
                  </Link>
                </Button>
              );
            })}
          </div>
        </div>
        {filtersOpen && (
          <section
            id="collection-filters"
            aria-label="Product filters"
            className="df-panel mb-6 mt-4 grid gap-6 p-5 md:grid-cols-2 xl:grid-cols-4"
          >
            <div>
              <h2 className="mb-3 text-[9px] font-bold uppercase tracking-wider">Size</h2>
              <div className="flex flex-wrap gap-2">
                {SIZES.map((s) => (
                  <Button
                    key={s}
                    variant={f.size === s ? "default" : "outline"}
                    aria-pressed={f.size === s}
                    onClick={toggle("size", s)}
                    className={`size-9 rounded-none p-0 ${f.size === s ? "bg-brand text-accent-foreground" : "border-border bg-transparent"}`}
                  >
                    {s}
                  </Button>
                ))}
              </div>
            </div>
            <div>
              <h2 className="mb-3 text-[9px] font-bold uppercase tracking-wider">Colour</h2>
              <div className="flex flex-wrap gap-2">
                {COLORS.map((c) => (
                  <Button
                    key={c}
                    size="sm"
                    variant={f.color === c ? "default" : "outline"}
                    aria-pressed={f.color === c}
                    onClick={toggle("color", c)}
                    className={`rounded-none text-[9px] uppercase ${f.color === c ? "bg-brand text-accent-foreground" : "border-border bg-transparent"}`}
                  >
                    <span
                      className="size-3 rounded-full border border-foreground/30"
                      style={{ backgroundColor: swatch[c] }}
                    />
                    {c}
                  </Button>
                ))}
              </div>
            </div>
            <div>
              <h2 className="mb-3 text-[9px] font-bold uppercase tracking-wider">Price</h2>
              <div className="flex flex-wrap gap-2">
                {PRICES.map((p) => (
                  <Button
                    key={p}
                    size="sm"
                    variant={f.maxPrice === p ? "default" : "outline"}
                    aria-pressed={f.maxPrice === p}
                    onClick={toggle("maxPrice", p)}
                    className={`rounded-none text-[9px] uppercase ${f.maxPrice === p ? "bg-brand text-accent-foreground" : "border-border bg-transparent"}`}
                  >
                    Under {inr(p + 1)}
                  </Button>
                ))}
              </div>
            </div>
            <div>
              <h2 className="mb-3 text-[9px] font-bold uppercase tracking-wider">Type</h2>
              <div className="flex flex-wrap gap-2">
                {(["tees", "winter", "jackets", "hoodies", "jeans"] as const).map((category) => (
                  <Button
                    key={category}
                    size="sm"
                    variant={f.category === category ? "default" : "outline"}
                    aria-pressed={f.category === category}
                    onClick={toggle("category", category)}
                    className={`rounded-none text-[9px] uppercase ${f.category === category ? "bg-brand text-accent-foreground" : "border-border bg-transparent"}`}
                  >
                    {category === "tees"
                      ? "Graphic tees"
                      : category === "jeans"
                        ? "Jeans / pants"
                        : CATEGORY_LABELS[category]}
                  </Button>
                ))}
              </div>
            </div>
            <Button
              variant="link"
              className="w-fit px-0 text-[9px] uppercase text-brand"
              onClick={() => nav({ to: "/shop", search: {} })}
            >
              Clear all
            </Button>
          </section>
        )}
        {(activeCount > 0 || f.q) && (
          <div className="mb-6 flex flex-wrap gap-2">
            {[
              categoryLabel,
              f.size,
              f.color,
              f.tag,
              f.maxPrice != null ? `Under ${inr(f.maxPrice + 1)}` : null,
              f.q ? `Search: ${f.q}` : null,
            ]
              .filter(Boolean)
              .map((label) => (
                <span
                  key={label}
                  className="border border-border bg-card px-3 py-2 text-[9px] font-semibold uppercase"
                >
                  {label}
                </span>
              ))}
            <Button size="sm" variant="ghost" onClick={() => nav({ to: "/shop", search: {} })}>
              <X />
              Clear all
            </Button>
          </div>
        )}
        <form
          role="search"
          className="mb-5 flex items-center border-b border-border xl:hidden"
          onSubmit={(e) => {
            e.preventDefault();
            const value = new FormData(e.currentTarget).get("q");
            nav({ to: ".", search: { ...f, q: String(value || "") } });
          }}
        >
          <input
            name="q"
            aria-label="Search products"
            placeholder="Search the collection"
            defaultValue={f.q || ""}
            className="min-w-0 flex-1 bg-transparent py-3 text-xs outline-none placeholder:text-muted-foreground"
          />
          <Button variant="ghost" size="icon" aria-label="Search">
            <Search />
          </Button>
        </form>
        {list.length === 0 ? (
          <div className="df-panel py-16 text-center">
            <p className="text-[9px] font-bold uppercase tracking-[0.24em] text-brand">
              {products.length === 0 ? "Archive / Loading the next drop" : "Archive / No match"}
            </p>
            <h3 className="mt-3 font-display text-3xl uppercase">
              {products.length === 0 ? "The rotation is being built." : "No pieces found."}
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
              {products.length === 0
                ? "The archive will show products as soon as the catalog is stocked."
                : f.category
                  ? `No ${CATEGORY_LABELS[f.category].toLowerCase()} match these filters.`
                  : "No products match these filters."}
            </p>
            <Button
              variant="outline"
              className="mt-5 rounded-none border-brand bg-transparent text-[9px] font-bold uppercase text-brand hover:bg-brand hover:text-accent-foreground"
              onClick={() => nav({ to: "/shop", search: {} })}
            >
              Clear filters
            </Button>
          </div>
        ) : (
          <>
            <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 lg:grid-cols-4">
              {pageProducts.map((p) => (
                <ProductCard key={p.id} p={p} />
              ))}
            </div>
            <nav
              aria-label="Product pages"
              className="mt-8 flex items-center justify-between gap-3 border-t border-border pt-4"
            >
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Previous products"
                disabled={currentPage === 1}
                onClick={() => setPage(currentPage - 1)}
                className="size-9 rounded-none border-border bg-transparent disabled:opacity-30"
              >
                <ChevronLeft />
              </Button>
              <p className="text-center text-[8px] font-semibold uppercase tracking-[0.12em] text-muted-foreground sm:text-[9px]">
                Displaying {(currentPage - 1) * pageSize + 1}–
                {Math.min(currentPage * pageSize, list.length)} of {list.length} pieces
                <span className="hidden sm:inline"> / End of current drop rotation</span>
              </p>
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Next products"
                disabled={currentPage >= pageCount}
                onClick={() => setPage(currentPage + 1)}
                className="size-9 rounded-none border-border bg-transparent disabled:opacity-30"
              >
                <ChevronRight />
              </Button>
            </nav>
          </>
        )}
      </main>
      <footer className="border-t px-4 py-8 text-center text-xs text-muted-foreground">
        {settings.footer_text}
      </footer>
    </div>
  );
}
