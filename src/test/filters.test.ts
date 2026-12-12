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
  { id: "jacket", sizes: ["L"], color: "Blue", price: 650, category: "Jackets" },
  { id: "hoodie", sizes: ["XL"], color: "Black", price: 750, category: "Hoodies" },
  // Named like a jacket but assigned to Tees: category wins, so it must stay out of Winter.
  {
    id: "mislabeled",
    name: "Winter Jacket Tee",
    sizes: ["M"],
    color: "Black",
    price: 300,
    category: "Oversized Tees",
  },
];
const inCategory = (category: NonNullable<Parameters<typeof filterProducts>[1]["category"]>) =>
  filterProducts(apparel, { category }).map((p) => p.id);
const ids = (f: Parameters<typeof filterProducts>[1]) => filterProducts(list, f).map((p) => p.id);

describe("filterProducts", () => {
  it("by size", () => expect(ids({ size: "XL" })).toEqual(["b", "c"]));
  it("by color", () => expect(ids({ color: "Olive" })).toEqual(["a", "c"]));
  it("by max price", () => expect(ids({ maxPrice: 1099 })).toEqual(["a", "b"]));
  it("combined", () => expect(ids({ size: "M", color: "Olive", maxPrice: 1200 })).toEqual(["a"]));
  it("matches tees by category only", () =>
    expect(inCategory("tees")).toEqual(["tee", "mislabeled"]));
  it("matches both jeans and pants categories", () =>
    expect(inCategory("jeans")).toEqual(["jeans", "pants"]));
  it("jackets only show jackets", () => expect(inCategory("jackets")).toEqual(["jacket"]));
  it("hoodies only show hoodies", () => expect(inCategory("hoodies")).toEqual(["hoodie"]));
  it("winter shows jackets and hoodies, never tees", () =>
    expect(inCategory("winter")).toEqual(["jacket", "hoodie"]));
  it("combines category with other filters", () =>
    expect(
      filterProducts(apparel, { category: "winter", size: "XL" }).map((p) => p.id),
    ).toEqual(["hoodie"]));
});
