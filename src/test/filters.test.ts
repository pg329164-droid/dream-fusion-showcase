import { describe, it, expect, vi } from "vitest";
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
import { filterProducts } from "../lib/products";

const list = [
  { id: "a", sizes: ["S", "M"], color: "Olive", price: 1099 },
  { id: "b", sizes: ["XL"], color: "Black", price: 999 },
  { id: "c", sizes: ["M", "XL"], color: "Olive", price: 1299 },
];
const apparel = [
  { id: "tee", sizes: ["M"], color: "Black", price: 100, category: "Oversized Tees" },
  { id: "jeans", sizes: ["M"], color: "Blue", price: 200, category: "Jeans" },
  { id: "pants", sizes: ["L"], color: "Olive", price: 150, category: "Pants" },
];
const ids = (f: Parameters<typeof filterProducts>[1]) => filterProducts(list, f).map((p) => p.id);

describe("filterProducts", () => {
  it("by size", () => expect(ids({ size: "XL" })).toEqual(["b", "c"]));
  it("by color", () => expect(ids({ color: "Olive" })).toEqual(["a", "c"]));
  it("by max price", () => expect(ids({ maxPrice: 1099 })).toEqual(["a", "b"]));
  it("combined", () => expect(ids({ size: "M", color: "Olive", maxPrice: 1200 })).toEqual(["a"]));
  it("matches tees by category", () =>
    expect(filterProducts(apparel, { category: "tees" }).map((p) => p.id)).toEqual(["tee"]));
  it("matches both jeans and pants categories", () =>
    expect(filterProducts(apparel, { category: "jeans" }).map((p) => p.id)).toEqual([
      "jeans",
      "pants",
    ]));
});
