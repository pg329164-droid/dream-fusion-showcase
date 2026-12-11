import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const SETTING_DEFAULTS = {
  brand_name: "Dream Fusion",
  offer_bar: "Free shipping over ₹999 | New drop every Friday",
  hero_badge: "Drop 07 — Live now",
  hero_title: "Built Oversized",
  hero_button: "Shop the drop",
  section_title: "Oversized Tees",
  crew_title: "Join the crew",
  crew_text: "Early access to drops. No spam.",
  footer_text: "© 2026 Dream Fusion. All rights reserved.",
  hero_image: "",
};
export type Settings = typeof SETTING_DEFAULTS;
export const SETTING_LABELS: Record<keyof Settings, string> = {
  brand_name: "Brand name", offer_bar: "Top offer bar (separate with |)", hero_badge: "Banner tag",
  hero_title: "Banner headline", hero_button: "Banner button", section_title: "Product section title",
  crew_title: "Bottom section title", crew_text: "Bottom section text", footer_text: "Footer text", hero_image: "Banner photo",
};

export const settingsQuery = queryOptions({
  queryKey: ["site-settings"],
  queryFn: async (): Promise<Settings> => {
    const { data, error } = await supabase.from("site_settings").select("key,value");
    if (error) throw new Error(error.message);
    const s = { ...SETTING_DEFAULTS };
    for (const r of data) if (r.key in s) s[r.key as keyof Settings] = r.value;
    return s;
  },
});

export const IMAGE_BUCKET = "product-images";
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

const MAX_IMAGE_SIDE = 1600;

/** Shrinks a photo to at most 1600px on its longest side and re-encodes it (WebP, else JPEG)
 *  so phones download a small file. Falls back to the original file if anything goes wrong. */
async function shrinkImage(file: File): Promise<File> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const toBlob = (canvas: HTMLCanvasElement, type: string) =>
      new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.85));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, width, height);
    let blob = await toBlob(canvas, "image/webp");
    if (!blob || blob.type !== "image/webp") {
      // Older browsers can't encode WebP: use JPEG on a white background instead.
      ctx.globalCompositeOperation = "destination-over";
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, width, height);
      blob = await toBlob(canvas, "image/jpeg");
    }
    bitmap.close();
    if (!blob || blob.size >= file.size) return file;
    const ext = blob.type === "image/webp" ? "webp" : "jpg";
    return new File([blob], `photo.${ext}`, { type: blob.type });
  } catch {
    return file;
  }
}

/** Uploads a photo to the public `product-images` bucket and returns its permanent public URL. Admin only. */
export async function uploadImage(original: File): Promise<string> {
  if (!IMAGE_TYPES.includes(original.type)) throw new Error("Please choose a JPG, PNG or WebP image.");
  if (original.size > MAX_IMAGE_BYTES) throw new Error("Image is too large. Maximum size is 10 MB.");
  const file = await shrinkImage(original);
  const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const up = await supabase.storage
    .from(IMAGE_BUCKET)
    .upload(path, file, { contentType: file.type, cacheControl: "31536000" });
  if (up.error) throw new Error(up.error.message);
  return supabase.storage.from(IMAGE_BUCKET).getPublicUrl(path).data.publicUrl;
}
