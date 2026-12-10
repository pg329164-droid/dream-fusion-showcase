CREATE TABLE public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  price integer NOT NULL,
  mrp integer NOT NULL,
  sizes text[] NOT NULL DEFAULT '{}',
  color text NOT NULL DEFAULT '',
  image_url text NOT NULL DEFAULT '',
  category text NOT NULL DEFAULT 'Oversized Tees',
  stock integer NOT NULL DEFAULT 0,
  tag text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.products TO anon, authenticated;
GRANT ALL ON public.products TO service_role;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Products are public" ON public.products FOR SELECT TO anon, authenticated USING (true);

CREATE TABLE public.cart_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  size text NOT NULL,
  quantity integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, product_id, size)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.cart_items TO authenticated;
GRANT ALL ON public.cart_items TO service_role;
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own cart" ON public.cart_items FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE TABLE public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  items jsonb NOT NULL DEFAULT '[]',
  total integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.orders TO authenticated;
GRANT ALL ON public.orders TO service_role;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "View own orders" ON public.orders FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Place own orders" ON public.orders FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id AND status = 'pending');

INSERT INTO public.products (slug,name,price,mrp,sizes,color,image_url,stock,tag,description) VALUES
('ronin-back-print','Ronin Back Print Oversized Tee',1199,1799,'{S,M,L,XL}','Black','/products/tee1.jpg',40,'Bestseller','Heavyweight 240 GSM cotton with a distressed anime-inspired back print. Dropped shoulders, boxy fit.'),
('chrome-club','Chrome Club Oversized Tee',999,1499,'{M,L,XL}','Off-White','/products/tee2.jpg',35,'New','Retro chrome typography on soft bone-white cotton. Relaxed oversized cut.'),
('burnout-skull','Burnout Skull Oversized Tee',1099,1599,'{S,M,L}','Olive','/products/tee3.jpg',25,'Trending','Skull and flame graphic on garment-dyed olive. Built boxy, made to layer.'),
('neon-tag','Neon Tag Acid Wash Tee',1299,1899,'{L,XL}','Charcoal','/products/tee4.jpg',15,'Limited','Acid-washed charcoal base with a loud neon graffiti print. Limited run.'),
('chrome-club-bone','Chrome Club Oversized Tee — Bone',899,1499,'{S,M}','Off-White','/products/tee2.jpg',20,'Restock','The fan-favourite Chrome Club, back in bone.'),
('ronin-jet-black','Ronin Back Print — Jet Black',1399,1999,'{M,L,XL}','Black','/products/tee1.jpg',30,'','Ronin print on a deeper jet-black heavyweight blank.'),
('neon-tag-charcoal','Neon Tag — Charcoal',1199,1799,'{S,M,L,XL}','Charcoal','/products/tee4.jpg',30,'','Neon Tag graphic on everyday charcoal.'),
('burnout-skull-olive','Burnout Skull — Olive',1049,1599,'{XL}','Olive','/products/tee3.jpg',10,'','Burnout Skull in deep olive, oversized fit.');