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

export type ShopCategory = "tees" | "jeans";
export type Filters = { size?: string; color?: string; maxPrice?: number; category?: ShopCategory };

export function matchesCategory(
  product: Pick<Product, "category"> & Partial<Pick<Product, "name">>,
  category: ShopCategory,
) {
  const label = `${product.category} ${product.name ?? ""}`.toLowerCase();
  return category === "tees"
    ? /\b(tee|tees|t-shirt|t-shirts|tshirt|tshirts)\b/.test(label)
    : /\b(jean|jeans|pant|pants|trouser|trousers)\b/.test(label);
}

export function filterProducts<
  T extends Pick<Product, "sizes" | "color" | "price"> &
    Partial<Pick<Product, "category" | "name">>,
>(list: T[], f: Filters) {
  return list.filter(
    (p) =>
      (!f.size || p.sizes.includes(f.size)) &&
      (!f.color || p.color === f.color) &&
      (f.maxPrice == null || p.price <= f.maxPrice) &&
      (!f.category || (p.category !== undefined && matchesCategory(p, f.category))),
  );
}
