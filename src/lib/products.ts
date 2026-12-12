import { queryOptions } from "@tanstack/react-query";
import { db } from "./db";

export const SIZES = ["S", "M", "L", "XL", "XXL"] as const;
export const COLORS = ["Black", "Off-White", "Olive", "Charcoal"] as const;

/** Every storefront section an admin can place a product in (a product can be in several). */
export const SECTIONS = [
  "New Drops",
  "Winter",
  "Jackets",
  "Hoodies",
  "Oversized Tees",
  "Collections",
  "Archive",
] as const;
export type Section = (typeof SECTIONS)[number];

/** Most photos a single product can have. The first one is the cover. */
export const MAX_IMAGES = 5;

export type Product = {
  id: string;
  slug: string;
  name: string;
  price: number;
  mrp: number;
  /** Cover photo: always the first entry of `images` (kept for the cart, orders and menus). */
  image_url: string;
  images: string[];
  tag: string;
  color: string;
  sizes: string[];
  description: string;
  /** Primary section, kept for older code paths. Use `sections` for filtering. */
  category: string;
  sections: string[];
  stock: number;
};

type ProductRow = Omit<Product, "images" | "sections"> & {
  images?: string[] | null;
  sections?: string[] | null;
};

/** Sections for rows saved before multi-select existed: derive them from the old single category. */
function legacySections(category: string): string[] {
  const c = (category ?? "").trim();
  if (!c) return [];
  const lower = c.toLowerCase();
  if (lower === "jackets") return ["Jackets", "Winter"];
  if (lower === "hoodies") return ["Hoodies", "Winter"];
  return [c];
}

/** Fills in `images` and `sections` for any row, so the rest of the app can rely on them. */
export function normalizeProduct(row: ProductRow): Product {
  const images = Array.from(new Set((row.images ?? []).filter(Boolean)));
  if (images.length === 0 && row.image_url) images.push(row.image_url);
  const sections = (row.sections ?? []).filter(Boolean);
  return {
    ...row,
    images,
    image_url: images[0] ?? row.image_url ?? "",
    sections: sections.length ? sections : legacySections(row.category),
  };
}

export const productsQuery = queryOptions({
  queryKey: ["products"],
  queryFn: async (): Promise<Product[]> => {
    const { data, error } = await db
      .from("products")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return ((data ?? []) as ProductRow[]).map(normalizeProduct);
  },
});

export const inr = (n: number) => "₹" + n.toLocaleString("en-IN");

/** The single label stored in the older `category` column: the product type if there is one. */
export function primaryCategory(sections: readonly string[]): string {
  const type = (["Jackets", "Hoodies", "Oversized Tees"] as const).find((c) => sections.includes(c));
  return type ?? sections[0] ?? "";
}

/** URL keys for the shop filter, one per storefront section. */
export type ShopCategory =
  | "new-drops"
  | "winter"
  | "jackets"
  | "hoodies"
  | "tees"
  | "collections"
  | "archive";

export const SHOP_CATEGORIES: readonly ShopCategory[] = [
  "new-drops",
  "winter",
  "jackets",
  "hoodies",
  "tees",
  "collections",
  "archive",
];

/** Which admin section each shop filter shows. */
export const CATEGORY_SECTION: Record<ShopCategory, Section> = {
  "new-drops": "New Drops",
  winter: "Winter",
  jackets: "Jackets",
  hoodies: "Hoodies",
  tees: "Oversized Tees",
  collections: "Collections",
  archive: "Archive",
};

export const CATEGORY_LABELS: Record<ShopCategory, string> = {
  "new-drops": "New drops",
  winter: "Winter",
  jackets: "Jackets",
  hoodies: "Hoodies",
  tees: "Oversized tees",
  collections: "Collections",
  archive: "Archive",
};

export type Filters = { size?: string; color?: string; maxPrice?: number; category?: ShopCategory };

/**
 * A product is in a section only if the admin selected that section for it.
 * Nothing is inferred from its name, and nothing is shared between sections automatically.
 */
export function matchesCategory(product: Pick<Product, "sections">, category: ShopCategory) {
  const wanted = CATEGORY_SECTION[category].toLowerCase();
  return product.sections.some((s) => s.trim().toLowerCase() === wanted);
}

export function filterProducts<
  T extends Pick<Product, "sizes" | "color" | "price"> & Partial<Pick<Product, "sections">>,
>(list: T[], f: Filters) {
  return list.filter(
    (p) =>
      (!f.size || p.sizes.includes(f.size)) &&
      (!f.color || p.color === f.color) &&
      (f.maxPrice == null || p.price <= f.maxPrice) &&
      (!f.category ||
        (p.sections !== undefined && matchesCategory({ sections: p.sections }, f.category))),
  );
}
