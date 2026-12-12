import { queryOptions } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

// The generated database types don't know about the reviews table yet, so use an untyped client here.
const db = supabase as unknown as SupabaseClient;

export type Review = {
  id: string;
  product_id: string;
  user_id: string;
  reviewer_name: string;
  rating: number;
  title: string;
  comment: string;
  created_at: string;
};

export type RatingStat = { avg: number; count: number };

/** Average rating and review count for every product, keyed by product id (one request for all cards). */
export const ratingsQuery = queryOptions({
  queryKey: ["ratings"],
  queryFn: async (): Promise<Record<string, RatingStat>> => {
    const { data, error } = await db
      .from("product_ratings")
      .select("product_id, avg_rating, review_count");
    if (error) throw new Error(error.message);
    const out: Record<string, RatingStat> = {};
    for (const row of data ?? []) {
      out[row.product_id as string] = {
        avg: Number(row.avg_rating),
        count: Number(row.review_count),
      };
    }
    return out;
  },
  staleTime: 60_000,
});

export const reviewsQuery = (productId: string) =>
  queryOptions({
    queryKey: ["reviews", productId],
    queryFn: async (): Promise<Review[]> => {
      const { data, error } = await db
        .from("reviews")
        .select("id, product_id, user_id, reviewer_name, rating, title, comment, created_at")
        .eq("product_id", productId)
        .order("created_at", { ascending: false });
      if (error) throw new Error(error.message);
      return (data ?? []) as Review[];
    },
  });

export type ReviewInput = {
  productId: string;
  rating: number;
  title: string;
  comment: string;
  name: string;
};

/** Creates the signed-in user's review for a product, or updates it (one review per user per product). */
export async function saveReview(input: ReviewInput): Promise<void> {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError) throw new Error(userError.message);
  if (!user) throw new Error("Please sign in to write a review.");
  const rating = Math.round(input.rating);
  const title = input.title.trim();
  const comment = input.comment.trim();
  if (rating < 1 || rating > 5) throw new Error("Please choose a star rating from 1 to 5.");
  if (!title) throw new Error("Please add a short title.");
  if (!comment) throw new Error("Please write your review.");
  const { error } = await db.from("reviews").upsert(
    {
      product_id: input.productId,
      user_id: user.id,
      reviewer_name: input.name.trim().slice(0, 60),
      rating,
      title: title.slice(0, 100),
      comment: comment.slice(0, 1500),
    },
    { onConflict: "product_id,user_id" },
  );
  if (error) throw new Error(error.message);
}
