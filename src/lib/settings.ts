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

/** Uploads a photo to Cloud storage and returns a long-lived link (10 years). Admin only. */
export async function uploadImage(file: File): Promise<string> {
  const path = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.]+/g, "-")}`;
  const up = await supabase.storage.from("site-images").upload(path, file, { contentType: file.type });
  if (up.error) throw new Error(up.error.message);
  const { data, error } = await supabase.storage.from("site-images").createSignedUrl(path, 60 * 60 * 24 * 365 * 10);
  if (error) throw new Error(error.message);
  return data.signedUrl;
}
