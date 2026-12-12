import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { Stars } from "./StarRating";
import { ratingsQuery, reviewsQuery, saveReview, type Review } from "../lib/reviews";

const RATING_WORDS = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];

function useCurrentUser() {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
      setReady(true);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, session) =>
      setUser(session?.user ?? null),
    );
    return () => data.subscription.unsubscribe();
  }, []);
  return { user, ready };
}

function ReviewForm({
  productId,
  existing,
  onSaved,
}: {
  productId: string;
  existing?: Review;
  onSaved: () => void;
}) {
  const qc = useQueryClient();
  const [rating, setRating] = useState(existing?.rating ?? 0);
  const [hover, setHover] = useState(0);
  const [name, setName] = useState(existing?.reviewer_name ?? "");
  const [title, setTitle] = useState(existing?.title ?? "");
  const [comment, setComment] = useState(existing?.comment ?? "");
  const m = useMutation({
    mutationFn: () => saveReview({ productId, rating, title, comment, name }),
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: reviewsQuery(productId).queryKey }),
        qc.invalidateQueries({ queryKey: ratingsQuery.queryKey }),
      ]);
      onSaved();
    },
  });
  const input =
    "mt-1 w-full border border-border bg-background px-3 py-2 text-sm font-normal normal-case outline-none focus:border-brand";
  const shown = hover || rating;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (rating) m.mutate();
      }}
      className="grid gap-4"
    >
      <fieldset>
        <legend className="text-[9px] font-bold uppercase tracking-[0.18em]">Your rating</legend>
        <div className="mt-2 flex items-center gap-1" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              aria-label={`${n} ${n === 1 ? "star" : "stars"}`}
              aria-pressed={rating === n}
              onMouseEnter={() => setHover(n)}
              onFocus={() => setHover(n)}
              onBlur={() => setHover(0)}
              onClick={() => setRating(n)}
              className="p-1 text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Star
                className={`size-7 ${shown >= n ? "fill-current" : "text-muted-foreground/40"}`}
              />
            </button>
          ))}
          <span className="ml-2 text-[10px] font-semibold uppercase text-muted-foreground">
            {shown ? RATING_WORDS[shown] : "Tap a star"}
          </span>
        </div>
      </fieldset>
      <label className="block text-[9px] font-bold uppercase tracking-[0.18em]">
        Your name (optional)
        <input
          value={name}
          maxLength={60}
          onChange={(e) => setName(e.target.value)}
          placeholder="Shown with your review"
          className={input}
        />
      </label>
      <label className="block text-[9px] font-bold uppercase tracking-[0.18em]">
        Review title
        <input
          required
          value={title}
          maxLength={100}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Sum it up in a few words"
          className={input}
        />
      </label>
      <label className="block text-[9px] font-bold uppercase tracking-[0.18em]">
        Your review
        <textarea
          required
          rows={4}
          value={comment}
          maxLength={1500}
          onChange={(e) => setComment(e.target.value)}
          placeholder="How is the fit, fabric and quality?"
          className={input}
        />
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <button
          disabled={m.isPending || !rating}
          className="h-11 bg-brand px-6 text-[10px] font-bold uppercase tracking-[0.16em] text-accent-foreground transition-colors hover:bg-brand/90 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {m.isPending ? "Saving…" : existing ? "Update review" : "Submit review"}
        </button>
        {!rating && (
          <span className="text-[10px] uppercase text-muted-foreground">
            Choose a star rating first
          </span>
        )}
        {m.isError && (
          <span role="alert" className="text-xs text-destructive">
            {m.error.message}
          </span>
        )}
      </div>
    </form>
  );
}

export function ReviewsSection({ productId }: { productId: string }) {
  const { user, ready } = useCurrentUser();
  const reviews = useQuery(reviewsQuery(productId));
  const ratings = useQuery(ratingsQuery);
  const [editing, setEditing] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const list = reviews.data ?? [];
  const mine = user ? list.find((r) => r.user_id === user.id) : undefined;
  // Average and count come from the same list the customer sees, so they always agree.
  const stat = list.length
    ? { avg: list.reduce((sum, r) => sum + r.rating, 0) / list.length, count: list.length }
    : ratings.data?.[productId];

  return (
    <section
      id="reviews"
      aria-label="Customer reviews"
      className="mx-auto max-w-[1500px] scroll-mt-24 px-4 py-12 md:px-8 md:py-16 lg:px-12"
    >
      <p className="mb-3 text-[9px] font-bold uppercase tracking-[0.22em] text-brand">
        Straight from the crew
      </p>
      <h2 className="font-display text-4xl uppercase md:text-5xl">
        Customer reviews<span className="text-brand"> //</span>
      </h2>

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-12">
        <div className="df-panel h-fit p-5 md:p-7">
          {stat && stat.count > 0 ? (
            <div className="mb-6 flex items-end gap-4 border-b border-border pb-5">
              <span className="font-display text-6xl leading-none">{stat.avg.toFixed(1)}</span>
              <div className="pb-1">
                <Stars value={stat.avg} className="size-5" />
                <p className="mt-1 text-[10px] font-semibold uppercase text-muted-foreground">
                  Based on {stat.count} {stat.count === 1 ? "review" : "reviews"}
                </p>
              </div>
            </div>
          ) : (
            <p className="mb-6 border-b border-border pb-5 text-sm text-muted-foreground">
              No reviews yet. Be the first to share how it fits.
            </p>
          )}

          {!ready ? null : !user ? (
            <div>
              <h3 className="font-display text-2xl uppercase">Write a review</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                Sign in to rate this piece and leave a review.
              </p>
              <Link
                to="/login"
                className="mt-4 inline-flex h-11 items-center bg-brand px-6 text-[10px] font-bold uppercase tracking-[0.16em] text-accent-foreground hover:bg-brand/90"
              >
                Sign in to review
              </Link>
            </div>
          ) : mine && !editing ? (
            <div>
              <h3 className="font-display text-2xl uppercase">Your review</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                {justSaved ? "Thanks! Your review is live. " : "You've reviewed this piece. "}
                You can update it any time.
              </p>
              <button
                type="button"
                onClick={() => {
                  setJustSaved(false);
                  setEditing(true);
                }}
                className="mt-4 h-11 border border-border px-6 text-[10px] font-bold uppercase tracking-[0.16em] hover:border-brand hover:text-brand"
              >
                Edit my review
              </button>
            </div>
          ) : (
            <div>
              <h3 className="mb-4 font-display text-2xl uppercase">
                {mine ? "Edit your review" : "Write a review"}
              </h3>
              <ReviewForm
                productId={productId}
                existing={mine}
                onSaved={() => {
                  setEditing(false);
                  setJustSaved(true);
                }}
              />
            </div>
          )}
        </div>

        <div>
          {reviews.isPending ? (
            <p className="text-sm text-muted-foreground">Loading reviews…</p>
          ) : reviews.isError ? (
            <p role="alert" className="text-sm text-destructive">
              Couldn't load reviews right now.
            </p>
          ) : list.length === 0 ? (
            <div className="df-panel p-6 text-sm text-muted-foreground">
              Nothing here yet. Reviews will show up as soon as customers post them.
            </div>
          ) : (
            <ul className="divide-y divide-border border border-border bg-card/40">
              {list.map((r) => (
                <li key={r.id} className="p-5 md:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <Stars value={r.rating} className="size-4" />
                      <span className="sr-only">
                        {r.rating} out of 5 stars
                      </span>
                      <h4 className="font-display text-lg uppercase leading-tight">{r.title}</h4>
                    </div>
                    <time
                      dateTime={r.created_at}
                      className="text-[10px] uppercase text-muted-foreground"
                    >
                      {new Date(r.created_at).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </time>
                  </div>
                  <p className="mt-3 whitespace-pre-line break-words text-sm leading-relaxed">
                    {r.comment}
                  </p>
                  <p className="mt-3 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    {r.reviewer_name || "Customer"}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
