import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const SIZES = ["S", "M", "L", "XL", "XXL"] as const;
export const COLORS = ["Black", "Off-White", "Olive", "Charcoal"] as const;

export type Product = {
  id: string;
  slug: string;
  name: string;
  price: number;
  mrp: number;
  image_url: string;
  tag: string;
  color: string;
  sizes: string[];
  description: string;
  category: string;
  stock: number;
};

export const productsQuery = queryOptions({
  queryKey: ["products"],
  queryFn: async (): Promise<Product[]> => {
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data;
  },
});

export const inr = (n: number) => "₹" + n.toLocaleString("en-IN");

/** The categories an admin can assign to a product. Jackets and Hoodies are the Winter section. */
export const PRODUCT_CATEGORIES = ["Oversized Tees", "Jackets", "Hoodies"] as const;
export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];

export type ShopCategory = "tees" | "jeans" | "winter" | "jackets" | "hoodies";
export const SHOP_CATEGORIES: readonly ShopCategory[] = [
  "tees",
  "jeans",
  "winter",
  "jackets",
  "hoodies",
];
export const CATEGORY_LABELS: Record<ShopCategory, string> = {
  tees: "Tees",
  jeans: "Jeans / Pants",
  winter: "Winter",
  jackets: "Jackets",
  hoodies: "Hoodies",
};
export type Filters = { size?: string; color?: string; maxPrice?: number; category?: ShopCategory };

/**
 * Strict matching on the product's assigned category only (never on its name), so a product
 * shows up in exactly the sections its category belongs to:
 *   Oversized Tees -> Tees      Jackets -> Jackets + Winter      Hoodies -> Hoodies + Winter
 */
export function matchesCategory(product: Pick<Product, "category">, category: ShopCategory) {
  const label = product.category.trim().toLowerCase();
  switch (category) {
    case "tees":
      return label === "oversized tees";
    case "jackets":
      return label === "jackets";
    case "hoodies":
      return label === "hoodies";
    case "winter":
      return label === "jackets" || label === "hoodies";
    case "jeans":
      return /\b(jean|jeans|pant|pants|trouser|trousers)\b/.test(label);
  }
}

export function filterProducts<
  T extends Pick<Product, "sizes" | "color" | "price"> &
    Partial<Pick<Product, "category">>,
>(list: T[], f: Filters) {
  return list.filter(
    (p) =>
      (!f.size || p.sizes.includes(f.size)) &&
      (!f.color || p.color === f.color) &&
      (f.maxPrice == null || p.price <= f.maxPrice) &&
      (!f.category ||
        (p.category !== undefined && matchesCategory({ category: p.category }, f.category))),
  );
}
