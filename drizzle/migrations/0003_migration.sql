CREATE TABLE public.site_settings (
  key text PRIMARY KEY,
  value text NOT NULL DEFAULT ''
);
GRANT SELECT ON public.site_settings TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.site_settings TO authenticated;
GRANT ALL ON public.site_settings TO service_role;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Settings are public" ON public.site_settings FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins add settings" ON public.site_settings FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins edit settings" ON public.site_settings FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
INSERT INTO public.site_settings (key, value) VALUES
 ('brand_name','OVRSZD'),
 ('offer_bar','Free shipping over ₹999 | New drop every Friday | Buy 2 get 10% off | Easy 7-day returns'),
 ('hero_badge','Drop 07 — Live now'),
 ('hero_title','Built Oversized'),
 ('hero_button','Shop the drop'),
 ('section_title','Oversized Tees'),
 ('crew_title','Join the crew'),
 ('crew_text','Early access to drops. No spam.'),
 ('footer_text','© 2026 OVRSZD. All rights reserved.');