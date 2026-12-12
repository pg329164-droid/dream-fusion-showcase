import { useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

/** Large preview with clickable thumbnails. `children` are badges drawn on top of the preview. */
export function ProductGallery({
  images,
  name,
  children,
}: {
  images: string[];
  name: string;
  children?: ReactNode;
}) {
  const [active, setActive] = useState(0);
  const count = images.length;
  const index = Math.min(active, Math.max(count - 1, 0));
  const go = (step: number) => setActive((index + step + count) % count);

  return (
    <div
      onKeyDown={(e) => {
        if (count < 2) return;
        if (e.key === "ArrowLeft") go(-1);
        if (e.key === "ArrowRight") go(1);
      }}
    >
      <div className="relative aspect-[4/4.4] overflow-hidden border border-border bg-card md:aspect-[4/4.1]">
        {images.map((src, i) => (
          <img
            key={src}
            src={src}
            alt={i === index ? `${name}, photo ${i + 1} of ${count}` : ""}
            aria-hidden={i !== index}
            className={`absolute inset-0 size-full object-cover transition-opacity duration-300 ${i === index ? "opacity-100" : "pointer-events-none opacity-0"}`}
            fetchPriority={i === 0 ? "high" : "low"}
            loading={i === 0 ? "eager" : "lazy"}
          />
        ))}
        {children}
        {count > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous photo"
              onClick={() => go(-1)}
              className="absolute left-2 top-1/2 grid size-10 -translate-y-1/2 place-items-center border border-foreground/30 bg-background/80 backdrop-blur transition-colors hover:border-brand hover:text-brand"
            >
              <ChevronLeft className="size-5" />
            </button>
            <button
              type="button"
              aria-label="Next photo"
              onClick={() => go(1)}
              className="absolute right-2 top-1/2 grid size-10 -translate-y-1/2 place-items-center border border-foreground/30 bg-background/80 backdrop-blur transition-colors hover:border-brand hover:text-brand"
            >
              <ChevronRight className="size-5" />
            </button>
            <span className="absolute bottom-3 left-3 border border-foreground/30 bg-background/80 px-2 py-1 text-[9px] font-bold uppercase tracking-wider backdrop-blur">
              {index + 1} / {count}
            </span>
          </>
        )}
      </div>
      {count > 1 && (
        <ul className="mt-3 grid grid-cols-5 gap-2" aria-label="Product photos">
          {images.map((src, i) => (
            <li key={src}>
              <button
                type="button"
                aria-label={`Show photo ${i + 1}`}
                aria-current={i === index}
                onClick={() => setActive(i)}
                className={`block aspect-square w-full overflow-hidden border transition-colors ${i === index ? "border-brand" : "border-border opacity-70 hover:border-foreground hover:opacity-100"}`}
              >
                <img src={src} alt="" loading="lazy" className="size-full object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
