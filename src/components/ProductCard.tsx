import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowUpRight, ShoppingBag } from "lucide-react";
import { addProductToCart, cartQuery } from "@/lib/cart";
import { SIZES, inr, type Product } from "../lib/products";
import { ratingsQuery } from "../lib/reviews";
import { RatingSummary } from "./StarRating";

export function ProductCard({ p }: { p: Product }) {
  const queryClient = useQueryClient();
  const ratings = useQuery(ratingsQuery);
  const [size, setSize] = useState<string>();
  const [status, setStatus] = useState<"idle" | "saving" | "added" | "signin" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");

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
      await queryClient.invalidateQueries({ queryKey: cartQuery(userId).queryKey });
      setStatus("added");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Couldn't add item. Please try again.",
      );
      setStatus("error");
    }
  }

  return (
    <article className="group min-w-0">
      <Link to="/product/$slug" params={{ slug: p.slug }} className="block">
        <div className="relative aspect-[4/5] overflow-hidden border border-border bg-card">
          <img
            src={p.images[0] ?? p.image_url}
            alt={p.name}
            loading="lazy"
            className={`absolute inset-0 size-full object-cover transition-all duration-500 group-hover:scale-[1.035] ${p.images[1] ? "group-hover:opacity-0" : ""}`}
          />
          {p.images[1] && (
            <img
              src={p.images[1]}
              alt=""
              aria-hidden="true"
              loading="lazy"
              className="absolute inset-0 size-full object-cover opacity-0 transition-all duration-500 group-hover:scale-[1.035] group-hover:opacity-100"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-background/60 via-transparent to-transparent opacity-70" />
          <span className="absolute left-2 top-2 bg-brand px-2 py-1 text-[8px] font-bold uppercase tracking-wider text-accent-foreground md:left-3 md:top-3 md:text-[9px]">
            {p.tag || "Drop 07"}
          </span>
          {p.stock > 0 && p.stock <= 15 && (
            <span className="absolute bottom-2 left-2 bg-background/90 px-2 py-1 text-[8px] font-bold uppercase tracking-wider md:bottom-3 md:left-3">
              Only {p.stock} left
            </span>
          )}
          {p.price < p.mrp && (
            <span className="absolute right-2 top-2 border border-foreground/30 bg-background/80 px-2 py-1 text-[8px] font-bold uppercase tracking-wider backdrop-blur md:right-3 md:top-3">
              -{Math.round((1 - p.price / p.mrp) * 100)}%
            </span>
          )}
        </div>
      </Link>
      <div className="border-x border-b border-border bg-card/60 p-3 md:p-4">
        <p className="text-[8px] uppercase tracking-[0.18em] text-muted-foreground md:text-[9px]">
          {p.color} / {p.category}
        </p>
        <Link
          to="/product/$slug"
          params={{ slug: p.slug }}
          className="mt-1 block min-h-9 font-display text-sm uppercase leading-tight hover:text-brand md:text-base"
        >
          {p.name}
        </Link>
        <Link
          to="/product/$slug"
          params={{ slug: p.slug }}
          hash="reviews"
          className="mt-1 block min-h-4"
        >
          <RatingSummary stat={ratings.data?.[p.id]} starClassName="size-3" />
        </Link>
        <p className="mt-1 line-clamp-1 text-[8px] uppercase tracking-wider text-muted-foreground">
          {p.description || `${p.category} / oversized silhouette`}
        </p>
        <p
          className={`mt-2 text-[8px] font-bold uppercase tracking-[0.12em] ${
            p.stock > 0 && p.stock <= 10 ? "text-destructive" : "text-muted-foreground"
          }`}
        >
          {p.stock > 0 ? `Stock / ${p.stock} left` : "Sold out"}
        </p>
        <p className="mt-2 flex flex-wrap items-center gap-2">
          <b className="text-sm">{inr(p.price)}</b>
          {p.price < p.mrp && <s className="text-[10px] text-muted-foreground">{inr(p.mrp)}</s>}
        </p>
        <div className="mt-3 flex gap-1">
          {SIZES.map((availableSize) => {
            const available = p.sizes.includes(availableSize);
            return (
              <button
                key={availableSize}
                type="button"
                aria-label={`Select size ${availableSize} for ${p.name}`}
                aria-pressed={size === availableSize}
                disabled={!available || p.stock <= 0}
                onClick={() => {
                  setSize(availableSize);
                  setStatus("idle");
                }}
                className={`min-w-0 flex-1 border px-1 py-2 text-[8px] font-bold uppercase transition-colors md:text-[9px] ${
                  size === availableSize
                    ? "border-brand bg-brand text-accent-foreground"
                    : available
                      ? "border-border hover:border-foreground/50"
                      : "cursor-not-allowed border-border/50 text-muted-foreground/40 line-through"
                }`}
              >
                {availableSize}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          disabled={!size || p.stock <= 0 || status === "saving" || status === "added"}
          onClick={addToBag}
          className="mt-2 flex h-9 w-full items-center justify-center gap-2 bg-brand px-2 text-[8px] font-bold uppercase tracking-wider text-accent-foreground transition-colors hover:bg-brand/90 disabled:cursor-not-allowed disabled:opacity-45 md:text-[9px]"
        >
          {p.stock <= 0 ? (
            "Sold out"
          ) : status === "saving" ? (
            "Adding…"
          ) : status === "added" ? (
            "Added to bag ✓"
          ) : (
            <>
              <ShoppingBag className="size-3" />
              {size ? "Add to bag" : "Choose size"}
              <ArrowUpRight className="size-3" />
            </>
          )}
        </button>
        {status === "signin" && (
          <p className="mt-2 text-[9px] text-muted-foreground">
            <Link to="/login" className="font-bold text-brand underline">
              Sign in
            </Link>{" "}
            to add to your bag.
          </p>
        )}
        {status === "error" && (
          <p role="alert" className="mt-2 text-[9px] text-destructive">
            {errorMessage}
          </p>
        )}
      </div>
    </article>
  );
}
