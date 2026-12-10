import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import type { Product } from "@/lib/products";

export function CollectionEditorial({ products }: { products: Product[] }) {
  const edits = [
    { color: "Black", title: "The dark edit", number: "01" },
    { color: "Off-White", title: "Light rotation", number: "02" },
  ];
  return (
    <section aria-label="Shop colour collections" className="grid md:grid-cols-2">
      {edits.map((edit) => {
        const photo = products.find((p) => p.color === edit.color);
        if (!photo) return null;
        return <Link key={edit.color} to="/shop" search={{ color: edit.color }} className="group relative block aspect-[4/5] overflow-hidden bg-card md:aspect-[5/4]">
          <img src={photo.image_url} alt={photo.name} loading="lazy" className="size-full object-cover transition-transform duration-700 group-hover:scale-105" />
          <div className="absolute inset-x-0 bottom-0 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4 bg-background/95 px-6 py-5 md:px-10">
            <div className="min-w-0"><p className="mb-2 text-[10px] font-semibold uppercase">{edit.number} / {edit.color} essentials</p><h2 className="font-display text-3xl uppercase md:text-4xl">{edit.title}</h2></div>
            <ArrowUpRight className="size-8 shrink-0" />
          </div>
        </Link>;
      })}
    </section>
  );
}