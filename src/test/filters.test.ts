import { describe, it, expect, vi } from "vitest";
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
import { filterProducts, normalizeProduct, primaryCategory } from "../lib/products";

const list = [
  { id: "a", sizes: ["S", "M"], color: "Olive", price: 1099 },
  { id: "b", sizes: ["XL"], color: "Black", price: 999 },
  { id: "c", sizes: ["M", "XL"], color: "Olive", price: 1299 },
];
const apparel = [
  { id: "tee", sizes: ["M"], color: "Black", price: 100, sections: ["Oversized Tees"] },
  // One jacket ticked for three sections at once.
  {
    id: "jacket",
    sizes: ["L"],
    color: "Blue",
    price: 650,
    sections: ["Jackets", "Winter", "New Drops"],
  },
  // Jackets only: must NOT show up in Winter because Winter was not ticked.
  { id: "jacket-only", sizes: ["L"], color: "Brown", price: 550, sections: ["Jackets"] },
  { id: "hoodie", sizes: ["XL"], color: "Black", price: 750, sections: ["Hoodies", "Winter"] },
  {
    id: "archive-tee",
    sizes: ["M"],
    color: "Olive",
    price: 300,
    sections: ["Oversized Tees", "Archive", "Collections"],
  },
  { id: "unassigned", sizes: ["M"], color: "Black", price: 100, sections: [] as string[] },
];
type Category = NonNullable<Parameters<typeof filterProducts>[1]["category"]>;
const inCategory = (category: Category) =>
  filterProducts(apparel, { category }).map((p) => p.id);
const ids = (f: Parameters<typeof filterProducts>[1]) => filterProducts(list, f).map((p) => p.id);

describe("filterProducts", () => {
  it("by size", () => expect(ids({ size: "XL" })).toEqual(["b", "c"]));
  it("by color", () => expect(ids({ color: "Olive" })).toEqual(["a", "c"]));
  it("by max price", () => expect(ids({ maxPrice: 1099 })).toEqual(["a", "b"]));
  it("combined", () => expect(ids({ size: "M", color: "Olive", maxPrice: 1200 })).toEqual(["a"]));
});

describe("section filtering", () => {
  it("tees show only products ticked for Oversized Tees", () =>
    expect(inCategory("tees")).toEqual(["tee", "archive-tee"]));
  it("jackets show every product ticked for Jackets", () =>
    expect(inCategory("jackets")).toEqual(["jacket", "jacket-only"]));
  it("winter shows only products ticked for Winter", () =>
    expect(inCategory("winter")).toEqual(["jacket", "hoodie"]));
  it("hoodies show only hoodies", () => expect(inCategory("hoodies")).toEqual(["hoodie"]));
  it("new drops, collections and archive are their own sections", () => {
    expect(inCategory("new-drops")).toEqual(["jacket"]);
    expect(inCategory("collections")).toEqual(["archive-tee"]);
    expect(inCategory("archive")).toEqual(["archive-tee"]);
  });
  it("a product appears in every ticked section and no other", () => {
    const sectionsOf = (id: string) =>
      (["tees", "jackets", "winter", "hoodies", "new-drops", "collections", "archive"] as const)
        .filter((c) => inCategory(c).includes(id))
        .sort();
    expect(sectionsOf("jacket")).toEqual(["jackets", "new-drops", "winter"]);
  });
  it("a product with no sections is in none", () =>
    (["tees", "jackets", "winter", "hoodies", "new-drops", "collections", "archive"] as const).forEach(
      (c) => expect(inCategory(c).includes("unassigned")).toEqual(false),
    ));
  it("combines a section with other filters", () =>
    expect(filterProducts(apparel, { category: "winter", size: "XL" }).map((p) => p.id)).toEqual([
      "hoodie",
    ]));
});

describe("normalizeProduct", () => {
  const row = {
    id: "p",
    slug: "p",
    name: "P",
    price: 1,
    mrp: 1,
    image_url: "cover.jpg",
    tag: "",
    color: "Black",
    sizes: ["M"],
    description: "",
    category: "Jackets",
    stock: 1,
  };
  it("older rows get their photo as the only image and sections from the old category", () => {
    const p = normalizeProduct(row);
    expect(p.images).toEqual(["cover.jpg"]);
    expect(p.image_url).toEqual("cover.jpg");
    expect(p.sections).toEqual(["Jackets", "Winter"]);
  });
  it("the first image is the cover and duplicates or blanks are dropped", () => {
    const p = normalizeProduct({
      ...row,
      images: ["b.jpg", "", "a.jpg", "b.jpg"],
      sections: ["Hoodies"],
    });
    expect(p.images).toEqual(["b.jpg", "a.jpg"]);
    expect(p.image_url).toEqual("b.jpg");
    expect(p.sections).toEqual(["Hoodies"]);
  });
  it("picks the product type as the primary category", () => {
    expect(primaryCategory(["New Drops", "Winter", "Jackets"])).toEqual("Jackets");
    expect(primaryCategory(["Archive"])).toEqual("Archive");
    expect(primaryCategory([])).toEqual("");
  });
});
