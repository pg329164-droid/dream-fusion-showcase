import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Product } from "@/lib/products";

export type CartLine = {
  id: string;
  product_id: string;
  quantity: number;
  size: string;
  product: Product | null;
};

export const cartQuery = (userId: string) =>
  queryOptions({
    queryKey: ["cart", userId],
    queryFn: async (): Promise<CartLine[]> => {
      const { data: rows, error } = await supabase
        .from("cart_items")
        .select("id, product_id, quantity, size")
        .eq("user_id", userId)
        .order("created_at");
      if (error) throw new Error(error.message);
      if (!rows.length) return [];

      const { data: products, error: productError } = await supabase
        .from("products")
        .select("*")
        .in(
          "id",
          rows.map((row) => row.product_id),
        );
      if (productError) throw new Error(productError.message);
      const byId = new Map(products.map((product) => [product.id, product]));
      return rows.map((row) => ({ ...row, product: byId.get(row.product_id) ?? null }));
    },
  });

export async function addProductToCart(productId: string, size: string) {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError) throw new Error(authError.message);
  if (!user) return null;

  const { data: existing, error: lookupError } = await supabase
    .from("cart_items")
    .select("id, quantity")
    .eq("user_id", user.id)
    .eq("product_id", productId)
    .eq("size", size)
    .maybeSingle();
  if (lookupError) throw new Error(lookupError.message);

  const { error } = existing
    ? await supabase
        .from("cart_items")
        .update({ quantity: existing.quantity + 1 })
        .eq("id", existing.id)
        .eq("user_id", user.id)
    : await supabase.from("cart_items").insert({ user_id: user.id, product_id: productId, size });
  if (error) throw new Error(error.message);

  return user.id;
}
