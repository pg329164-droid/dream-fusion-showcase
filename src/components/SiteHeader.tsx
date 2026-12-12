import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { SETTING_DEFAULTS, settingsQuery } from "@/lib/settings";
import { useEffect, useState } from "react";
import {
  Search,
  UserRound,
  Menu,
  X,
  ChevronDown,
  ShoppingBag,
  Store,
  Minus,
  Plus,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { productsQuery } from "@/lib/products";
import { ArrowUpRight } from "lucide-react";
import { cartQuery } from "@/lib/cart";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import type { User } from "@supabase/supabase-js";
import type { FormEvent } from "react";

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [user, setUser] = useState<User | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const qc = useQueryClient();
  const nav = useNavigate();
  const brand = useQuery(settingsQuery).data?.brand_name ?? SETTING_DEFAULTS.brand_name;
  const products = useQuery(productsQuery).data ?? [];
  const cart = useQuery({ ...cartQuery(user?.id ?? ""), enabled: Boolean(user) });
  const lines = cart.data ?? [];
  const cartCount = lines.reduce((sum, line) => sum + line.quantity, 0);
  const subtotal = lines.reduce((sum, line) => sum + (line.product?.price ?? 0) * line.quantity, 0);
  const freeShippingRemaining = Math.max(999 - subtotal, 0);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setUser(data.session?.user ?? null));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setUser(s?.user ?? null));
    return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    if (!user) {
      setIsAdmin(false);
      return;
    }
    let active = true;
    supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .eq("role", "admin")
      .maybeSingle()
      .then(({ data }) => {
        if (active) setIsAdmin(Boolean(data));
      });
    return () => {
      active = false;
    };
  }, [user]);
  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast.error(`Couldn't log out: ${error.message}`);
      return;
    }
    nav({ to: "/login", replace: true });
  }

  function searchProducts(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    nav({ to: "/shop", search: search.trim() ? { q: search.trim() } : {} });
    setMenuOpen(false);
    setSearchOpen(false);
  }

  return (
    <header
      className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          setShopOpen(false);
          setMenuOpen(false);
          setSearchOpen(false);
        }
      }}
    >
      <div className="relative mx-auto grid min-h-16 max-w-[1600px] grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 md:px-8 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] lg:px-12">
        <nav
          aria-label="Main navigation"
          className="hidden min-w-0 items-center gap-5 text-[9px] font-bold uppercase tracking-[0.12em] xl:gap-6 lg:flex"
        >
          <Button
            variant="ghost"
            className="px-0 text-[9px] font-bold uppercase tracking-[0.12em] hover:bg-transparent"
            aria-expanded={shopOpen}
            aria-controls="shop-menu"
            onClick={() => setShopOpen(!shopOpen)}
            onMouseEnter={() => setShopOpen(true)}
          >
            Shop <ChevronDown className="size-3" />
          </Button>
          <Link to="/shop" search={{ category: "new-drops" }} className="hover:text-brand">
            New drops
          </Link>
          <div className="group relative">
            <Link
              to="/shop"
              search={{ category: "winter" }}
              className="hover:text-brand group-hover:text-brand"
            >
              Winter
            </Link>
            <div className="absolute left-0 top-full z-40 hidden pt-4 group-focus-within:block group-hover:block">
              <div className="min-w-40 space-y-3 border border-border bg-background p-4">
                <Link
                  to="/shop"
                  search={{ category: "winter" }}
                  className="block whitespace-nowrap hover:text-brand"
                >
                  All winter
                </Link>
                <Link
                  to="/shop"
                  search={{ category: "jackets" }}
                  className="block whitespace-nowrap hover:text-brand"
                >
                  Jackets
                </Link>
                <Link
                  to="/shop"
                  search={{ category: "hoodies" }}
                  className="block whitespace-nowrap hover:text-brand"
                >
                  Hoodies
                </Link>
              </div>
            </div>
          </div>
          <Link to="/shop" search={{ size: "XL" }} className="hover:text-brand">
            Oversized
          </Link>
          <Link to="/shop" search={{ category: "collections" }} className="hover:text-brand">
            Collections
          </Link>
          <Link to="/shop" search={{ category: "archive" }} className="hover:text-brand">
            Archive
          </Link>
        </nav>
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden transition-colors hover:bg-muted"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          aria-controls={menuOpen ? "mobile-navigation" : undefined}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? <X /> : <Menu />}
        </Button>
        <Link
          to="/"
          className="min-w-0 break-words text-center font-display text-xl uppercase tracking-wide md:text-3xl"
        >
          {brand}
        </Link>
        <div className="flex min-w-0 shrink-0 items-center justify-end gap-1 md:gap-4">
          <Button
            asChild
            variant="ghost"
            size="icon"
            title="Shop all"
            aria-label="Shop all"
            className="rounded-full"
          >
            <Link to="/shop">
              <Store />
            </Link>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            title={searchOpen ? "Close search" : "Search"}
            aria-label={searchOpen ? "Close search" : "Search products"}
            aria-expanded={searchOpen}
            aria-controls={searchOpen ? "header-search" : undefined}
            onClick={() => {
              setSearchOpen(!searchOpen);
              setMenuOpen(false);
            }}
            className="rounded-full"
          >
            {searchOpen ? <X /> : <Search />}
          </Button>
          {user ? (
            <>
              <Sheet open={cartOpen} onOpenChange={setCartOpen}>
                <button
                  type="button"
                  onClick={() => setCartOpen(true)}
                  aria-label={`Shopping cart, ${cartCount} items`}
                  className="relative inline-flex size-10 items-center justify-center rounded-full transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <ShoppingBag className="size-5" />
                  {cartCount > 0 && (
                    <span
                      aria-hidden="true"
                      className="absolute right-0 top-0 flex min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold text-foreground ring-2 ring-background"
                    >
                      {cartCount > 99 ? "99+" : cartCount}
                    </span>
                  )}
                </button>
                <SheetContent className="flex w-full flex-col overflow-y-auto sm:max-w-lg">
                  <SheetHeader>
                    <SheetTitle className="font-display text-3xl uppercase">
                      Your bag <span className="font-sans text-sm text-brand">/ {cartCount}</span>
                    </SheetTitle>
                  </SheetHeader>
                  {!cart.isError && (
                    <div className="mt-5 border-y border-border py-3">
                      <p className="text-[9px] font-semibold uppercase tracking-wider">
                        {freeShippingRemaining === 0
                          ? "Free shipping unlocked"
                          : `You're ₹${freeShippingRemaining.toLocaleString("en-IN")} away from free shipping`}
                      </p>
                      <div className="mt-2 h-1 overflow-hidden bg-muted">
                        <div
                          className="h-full bg-brand transition-[width]"
                          style={{ width: `${Math.min((subtotal / 999) * 100, 100)}%` }}
                        />
                      </div>
                    </div>
                  )}
                  {cart.isPending ? (
                    <p className="py-8 text-sm">Loading bag…</p>
                  ) : cart.isError ? (
                    <p className="py-8 text-sm text-destructive">
                      Couldn't load your bag. {cart.error.message}
                    </p>
                  ) : lines.length === 0 ? (
                    <p className="py-8 text-sm text-muted-foreground">Your bag is empty.</p>
                  ) : (
                    <>
                      <div className="mt-4 flex-1 divide-y divide-border border-y border-border">
                        {lines.map((line) => (
                          <div key={line.id} className="flex gap-4 py-4">
                            {line.product && (
                              <img
                                src={line.product.image_url}
                                alt={line.product.name}
                                className="size-20 border border-border bg-muted object-cover"
                              />
                            )}
                            <div className="min-w-0 flex-1">
                              <p className="font-bold uppercase">
                                {line.product?.name ?? "Unavailable item"}
                              </p>
                              <p className="mt-1 text-xs text-muted-foreground">
                                Size {line.size} ·{" "}
                                {line.product
                                  ? `₹${line.product.price.toLocaleString("en-IN")}`
                                  : ""}
                              </p>
                              <div className="mt-3 flex items-center gap-3">
                                <button
                                  aria-label={`Decrease ${line.product?.name} quantity`}
                                  disabled={line.quantity <= 1}
                                  className="border p-1 disabled:opacity-40"
                                  onClick={async () => {
                                    const { error } = await supabase
                                      .from("cart_items")
                                      .update({ quantity: line.quantity - 1 })
                                      .eq("id", line.id)
                                      .eq("user_id", user.id);
                                    if (error) toast.error(error.message);
                                    else
                                      qc.invalidateQueries({
                                        queryKey: cartQuery(user.id).queryKey,
                                      });
                                  }}
                                >
                                  <Minus className="size-3" />
                                </button>
                                <span className="text-sm">{line.quantity}</span>
                                <button
                                  aria-label={`Increase ${line.product?.name} quantity`}
                                  disabled={!line.product || line.quantity >= line.product.stock}
                                  className="border p-1 disabled:opacity-40"
                                  onClick={async () => {
                                    const { error } = await supabase
                                      .from("cart_items")
                                      .update({ quantity: line.quantity + 1 })
                                      .eq("id", line.id)
                                      .eq("user_id", user.id);
                                    if (error) toast.error(error.message);
                                    else
                                      qc.invalidateQueries({
                                        queryKey: cartQuery(user.id).queryKey,
                                      });
                                  }}
                                >
                                  <Plus className="size-3" />
                                </button>
                                <button
                                  aria-label={`Remove ${line.product?.name} from cart`}
                                  className="ml-auto p-1 text-muted-foreground hover:text-destructive"
                                  onClick={async () => {
                                    const { error } = await supabase
                                      .from("cart_items")
                                      .delete()
                                      .eq("id", line.id)
                                      .eq("user_id", user.id);
                                    if (error) toast.error(error.message);
                                    else
                                      qc.invalidateQueries({
                                        queryKey: cartQuery(user.id).queryKey,
                                      });
                                  }}
                                >
                                  <Trash2 className="size-4" />
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="space-y-4 border-t pt-4">
                        <div className="flex justify-between text-xs font-bold uppercase tracking-wider">
                          <span>Subtotal</span>
                          <span>₹{subtotal.toLocaleString("en-IN")}</span>
                        </div>
                        <p className="text-[10px] text-muted-foreground">
                          Shipping and taxes calculated at checkout.
                        </p>
                        <Button
                          asChild
                          className="h-12 w-full bg-brand text-[10px] font-bold uppercase tracking-wider text-accent-foreground hover:bg-brand/90"
                          disabled={lines.some((line) => !line.product)}
                        >
                          <Link to="/checkout" onClick={() => setCartOpen(false)}>
                            Proceed to checkout <ArrowUpRight />
                          </Link>
                        </Button>
                      </div>
                    </>
                  )}
                </SheetContent>
              </Sheet>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    aria-label={`Open profile menu for ${user.email ?? "your account"}`}
                    className="flex size-10 items-center justify-center overflow-hidden rounded-full border border-foreground/20 bg-muted font-bold uppercase transition-colors hover:border-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {user.user_metadata?.["avatar_url"] ? (
                      <img
                        src={String(user.user_metadata["avatar_url"])}
                        alt=""
                        className="size-full object-cover"
                      />
                    ) : (
                      <span>
                        {String(user.user_metadata?.["full_name"] ?? user.email ?? "U")
                          .split(/[\s@._-]+/)
                          .filter(Boolean)
                          .slice(0, 2)
                          .map((part) => part[0])
                          .join("")}
                      </span>
                    )}
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuLabel className="max-w-44 truncate text-xs text-muted-foreground">
                    {user.email}
                  </DropdownMenuLabel>
                  <DropdownMenuItem asChild>
                    <Link to="/orders" className="w-full">
                      My Orders
                    </Link>
                  </DropdownMenuItem>
                  {isAdmin && (
                    <DropdownMenuItem asChild>
                      <Link to="/admin" className="w-full">
                        Admin dashboard
                      </Link>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={signOut} className="text-destructive">
                    Log Out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <>
              <Button asChild variant="ghost" size="icon" title="Log in" aria-label="Log in">
                <Link to="/login">
                  <UserRound />
                </Link>
              </Button>
              <Button
                asChild
                variant="ghost"
                size="icon"
                title="Sign in to view your cart"
                aria-label="Sign in to view your cart"
              >
                <Link to="/login">
                  <ShoppingBag />
                </Link>
              </Button>
            </>
          )}
        </div>
      </div>
      <nav
        aria-label="Quick shop categories"
        className="border-t border-foreground/10 bg-background lg:hidden"
      >
        <div className="mx-auto flex max-w-[1600px] items-center gap-7 overflow-x-auto px-4 text-[11px] font-semibold uppercase tracking-wider md:px-8">
          <Link
            to="/shop"
            className="shrink-0 border-b-2 border-transparent py-3 transition-colors hover:border-brand"
          >
            Shop all
          </Link>
          <Link
            to="/shop"
            search={{ category: "tees" }}
            className="shrink-0 border-b-2 border-transparent py-3 transition-colors hover:border-brand"
          >
            Tees
          </Link>
          <Link
            to="/shop"
            search={{ category: "new-drops" }}
            className="shrink-0 border-b-2 border-transparent py-3 transition-colors hover:border-brand"
          >
            New drops
          </Link>
          <Link
            to="/shop"
            search={{ category: "collections" }}
            className="shrink-0 border-b-2 border-transparent py-3 transition-colors hover:border-brand"
          >
            Collections
          </Link>
          <Link
            to="/shop"
            search={{ category: "archive" }}
            className="shrink-0 border-b-2 border-transparent py-3 transition-colors hover:border-brand"
          >
            Archive
          </Link>
          <Link
            to="/shop"
            search={{ category: "winter" }}
            className="shrink-0 border-b-2 border-transparent py-3 transition-colors hover:border-brand"
          >
            Winter
          </Link>
          <Link
            to="/shop"
            search={{ category: "jackets" }}
            className="shrink-0 border-b-2 border-transparent py-3 transition-colors hover:border-brand"
          >
            Jackets
          </Link>
          <Link
            to="/shop"
            search={{ category: "hoodies" }}
            className="shrink-0 border-b-2 border-transparent py-3 transition-colors hover:border-brand"
          >
            Hoodies
          </Link>
          <Link
            to="/shop"
            search={{ maxPrice: 999 }}
            className="shrink-0 border-b-2 border-transparent py-3 transition-colors hover:border-brand"
          >
            Under ₹999
          </Link>
        </div>
      </nav>
      {searchOpen && (
        <div id="header-search" className="border-t bg-background px-4 py-4 md:px-8 lg:px-12">
          <form
            role="search"
            onSubmit={searchProducts}
            className="mx-auto flex h-11 max-w-[1600px] items-center border border-foreground px-3"
          >
            <Search className="mr-3 size-4 shrink-0" />
            <input
              aria-label="Search products"
              placeholder="Search products…"
              autoFocus
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="min-w-0 flex-1 bg-transparent text-sm outline-none"
            />
            <Button type="submit" variant="ghost" size="sm" className="uppercase">
              Search
            </Button>
          </form>
        </div>
      )}
      {shopOpen && (
        <nav
          id="shop-menu"
          aria-label="Shop collections"
          className="absolute inset-x-0 top-full hidden border-b bg-background lg:block"
          onMouseLeave={() => setShopOpen(false)}
        >
          <div className="mx-auto grid max-w-[1600px] grid-cols-[1fr_1fr_1fr_2fr] gap-10 px-12 py-8">
            <div className="space-y-4">
              <p className="mb-6 text-[10px] font-semibold uppercase text-muted-foreground">
                Explore / 01
              </p>
              <Link
                to="/shop"
                onClick={() => setShopOpen(false)}
                className="block font-display text-3xl uppercase"
              >
                Shop all <ArrowUpRight className="inline size-5" />
              </Link>
              <Link
                to="/shop"
                search={{ size: "XL" }}
                onClick={() => setShopOpen(false)}
                className="block text-sm uppercase"
              >
                Oversized XL
              </Link>
              <Link
                to="/shop"
                search={{ maxPrice: 999 }}
                onClick={() => setShopOpen(false)}
                className="block text-sm uppercase"
              >
                Under ₹999
              </Link>
              <Link
                to="/shop"
                search={{ category: "tees" }}
                onClick={() => setShopOpen(false)}
                className="block text-sm uppercase"
              >
                Tees
              </Link>
              <Link
                to="/shop"
                search={{ category: "new-drops" }}
                onClick={() => setShopOpen(false)}
                className="block text-sm uppercase"
              >
                New drops
              </Link>
              <Link
                to="/shop"
                search={{ category: "collections" }}
                onClick={() => setShopOpen(false)}
                className="block text-sm uppercase"
              >
                Collections
              </Link>
              <Link
                to="/shop"
                search={{ category: "archive" }}
                onClick={() => setShopOpen(false)}
                className="block text-sm uppercase"
              >
                Archive
              </Link>
            </div>
            <div className="space-y-4">
              <p className="mb-6 text-[10px] font-semibold uppercase text-muted-foreground">
                Winter / 02
              </p>
              <Link
                to="/shop"
                search={{ category: "winter" }}
                onClick={() => setShopOpen(false)}
                className="block font-display text-3xl uppercase"
              >
                Winter <ArrowUpRight className="inline size-5" />
              </Link>
              <Link
                to="/shop"
                search={{ category: "jackets" }}
                onClick={() => setShopOpen(false)}
                className="block text-sm uppercase hover:underline"
              >
                Jackets
              </Link>
              <Link
                to="/shop"
                search={{ category: "hoodies" }}
                onClick={() => setShopOpen(false)}
                className="block text-sm uppercase hover:underline"
              >
                Hoodies
              </Link>
            </div>
            <div className="space-y-4">
              <p className="mb-6 text-[10px] font-semibold uppercase text-muted-foreground">
                Colour edits / 03
              </p>
              {["Black", "Off-White", "Olive", "Charcoal"].map((color) => (
                <Link
                  key={color}
                  to="/shop"
                  search={{ color }}
                  onClick={() => setShopOpen(false)}
                  className="block text-sm uppercase hover:underline"
                >
                  {color}
                </Link>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-4">
              {["Black", "Off-White"].map((color) => {
                const product = products.find((p) => p.color === color);
                if (!product) return null;
                return (
                  <Link
                    key={color}
                    to="/shop"
                    search={{ color }}
                    onClick={() => setShopOpen(false)}
                    className="group relative aspect-[5/4] overflow-hidden bg-card"
                  >
                    <img
                      src={product.image_url}
                      alt={product.name}
                      className="size-full object-cover transition-transform group-hover:scale-105"
                    />
                    <span className="absolute inset-x-0 bottom-0 flex justify-between bg-background/95 px-4 py-3 text-xs font-semibold uppercase">
                      {color} edit <ArrowUpRight className="size-4" />
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </nav>
      )}
      {menuOpen && (
        <nav
          id="mobile-navigation"
          aria-label="Mobile navigation"
          className="border-t bg-background px-4 py-5 text-xs font-semibold uppercase lg:hidden"
        >
          <div className="mx-auto max-w-[1600px] space-y-6 md:px-4">
            <div className="grid gap-6 sm:grid-cols-2">
              <div className="space-y-4">
                <p className="text-[10px] tracking-wider text-muted-foreground">Shop</p>
                <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                  <Link to="/shop" onClick={() => setMenuOpen(false)}>
                    Shop all
                  </Link>
                  <Link to="/shop" search={{ category: "tees" }} onClick={() => setMenuOpen(false)}>
                    Tees
                  </Link>
                  <Link
                    to="/shop"
                    search={{ category: "new-drops" }}
                    onClick={() => setMenuOpen(false)}
                  >
                    New drops
                  </Link>
                  <Link
                    to="/shop"
                    search={{ category: "collections" }}
                    onClick={() => setMenuOpen(false)}
                  >
                    Collections
                  </Link>
                  <Link
                    to="/shop"
                    search={{ category: "archive" }}
                    onClick={() => setMenuOpen(false)}
                  >
                    Archive
                  </Link>
                  <Link
                    to="/shop"
                    search={{ category: "winter" }}
                    onClick={() => setMenuOpen(false)}
                  >
                    Winter
                  </Link>
                  <Link
                    to="/shop"
                    search={{ category: "jackets" }}
                    onClick={() => setMenuOpen(false)}
                  >
                    Jackets
                  </Link>
                  <Link
                    to="/shop"
                    search={{ category: "hoodies" }}
                    onClick={() => setMenuOpen(false)}
                  >
                    Hoodies
                  </Link>
                  <Link to="/shop" search={{ size: "XL" }} onClick={() => setMenuOpen(false)}>
                    Oversized XL
                  </Link>
                  <Link to="/shop" search={{ maxPrice: 999 }} onClick={() => setMenuOpen(false)}>
                    Under ₹999
                  </Link>
                </div>
              </div>
              <div className="space-y-4 border-t pt-5 sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
                <p className="text-[10px] tracking-wider text-muted-foreground">Colour edits</p>
                <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                  {["Black", "Off-White", "Olive", "Charcoal"].map((color) => (
                    <Link
                      key={color}
                      to="/shop"
                      search={{ color }}
                      onClick={() => setMenuOpen(false)}
                    >
                      {color}
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}
