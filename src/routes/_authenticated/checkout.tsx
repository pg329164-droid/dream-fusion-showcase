import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader } from "@/components/SiteHeader";
import { cartQuery } from "@/lib/cart";
import { inr } from "@/lib/products";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/checkout")({
  head: () => ({ meta: [{ title: "Checkout — Dream Fusion" }, { name: "robots", content: "noindex" }] }),
  component: Checkout,
});

type Address = {
  fullName: string;
  phone: string;
  pincode: string;
  house: string;
  street: string;
  city: string;
  state: string;
};

const EMPTY_ADDRESS: Address = {
  fullName: "",
  phone: "",
  pincode: "",
  house: "",
  street: "",
  city: "",
  state: "",
};

function Checkout() {
  const [userId, setUserId] = useState("");
  const [authError, setAuthError] = useState("");
  const [step, setStep] = useState<1 | 2>(1);
  const [address, setAddress] = useState(EMPTY_ADDRESS);
  const [paymentMethod, setPaymentMethod] = useState<"UPI" | "COD">("COD");
  const [upiId, setUpiId] = useState("");
  const [orderId, setOrderId] = useState("");
  const qc = useQueryClient();
  useEffect(() => {
    supabase.auth.getUser().then(({ data, error }) => {
      if (error) setAuthError(error.message);
      else if (data.user) setUserId(data.user.id);
      else setAuthError("Your session has expired. Please sign in again.");
    });
  }, []);

  const cart = useQuery({ ...cartQuery(userId), enabled: Boolean(userId) });
  const lines = cart.data ?? [];
  const total = lines.reduce((sum, line) => sum + (line.product?.price ?? 0) * line.quantity, 0);
  const order = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc("place_order", {
        p_customer_name: address.fullName,
        p_phone: address.phone,
        p_address: {
          pincode: address.pincode,
          house: address.house,
          street: address.street,
          city: address.city,
          state: address.state,
        },
        p_payment_method: paymentMethod,
        p_upi_id: paymentMethod === "UPI" ? upiId.trim() : null,
      });
      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: async (id) => {
      setOrderId(id);
      await Promise.all([
        qc.invalidateQueries({ queryKey: cartQuery(userId).queryKey }),
        qc.invalidateQueries({ queryKey: ["customer-orders", userId] }),
      ]);
    },
  });

  const input =
    "mt-1 w-full border bg-background px-3 py-3 text-sm font-normal normal-case outline-none focus:border-primary";
  if (orderId) {
    return (
      <div className="min-h-screen bg-background">
        <SiteHeader />
        <main className="mx-auto max-w-xl px-4 py-20 text-center">
          <p className="text-xs font-bold uppercase text-muted-foreground">Order confirmed</p>
          <h1 className="mt-3 font-display text-5xl uppercase">You're all set.</h1>
          <p className="mt-4 text-sm">
            Your order{" "}
            <span className="font-mono font-bold">#{orderId.slice(0, 8).toUpperCase()}</span> is now
            processing. We’ll keep you updated.
          </p>
          <Button asChild className="mt-8 uppercase">
            <Link to="/orders">View my orders</Link>
          </Button>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto grid max-w-6xl gap-10 px-4 py-10 lg:grid-cols-[minmax(0,1fr)_360px]">
        <section>
          <Link to="/shop" className="text-xs font-bold uppercase underline">
            ← Continue shopping
          </Link>
          <h1 className="mt-5 font-display text-5xl uppercase">Checkout</h1>
          <div className="mt-7 flex items-center gap-3 text-xs font-bold uppercase">
            <span className={step === 1 ? "text-foreground" : "text-muted-foreground"}>
              01 / Delivery address
            </span>
            <span className="h-px flex-1 bg-border" />
            <span className={step === 2 ? "text-foreground" : "text-muted-foreground"}>
              02 / Payment
            </span>
          </div>
          {authError ? (
            <p role="alert" className="py-10 text-sm text-destructive">
              Couldn't verify your account: {authError}
            </p>
          ) : !userId || cart.isPending ? (
            <p className="py-10 text-sm text-muted-foreground">Loading your bag…</p>
          ) : cart.isError ? (
            <p className="py-10 text-sm text-destructive">
              Couldn't load your bag: {cart.error.message}
            </p>
          ) : !lines.length ? (
            <div className="py-10">
              <p className="text-sm">Your bag is empty.</p>
              <Button asChild variant="link" className="px-0">
                <Link to="/shop">Explore the collection</Link>
              </Button>
            </div>
          ) : step === 1 ? (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                setStep(2);
              }}
              className="mt-7 grid gap-4 sm:grid-cols-2"
            >
              <label className="text-xs font-bold uppercase sm:col-span-2">
                Full name
                <input
                  autoComplete="name"
                  required
                  minLength={2}
                  value={address.fullName}
                  onChange={(e) => setAddress({ ...address, fullName: e.target.value })}
                  className={input}
                />
              </label>
              <label className="text-xs font-bold uppercase">
                Phone number
                <input
                  autoComplete="tel"
                  type="tel"
                  required
                  inputMode="numeric"
                  pattern="[0-9]{10}"
                  title="Enter a 10-digit mobile number"
                  value={address.phone}
                  onChange={(e) =>
                    setAddress({
                      ...address,
                      phone: e.target.value.replace(/\D/g, "").slice(0, 10),
                    })
                  }
                  className={input}
                />
              </label>
              <label className="text-xs font-bold uppercase">
                Pincode
                <input
                  autoComplete="postal-code"
                  required
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  title="Enter a 6-digit pincode"
                  value={address.pincode}
                  onChange={(e) =>
                    setAddress({
                      ...address,
                      pincode: e.target.value.replace(/\D/g, "").slice(0, 6),
                    })
                  }
                  className={input}
                />
              </label>
              <label className="text-xs font-bold uppercase">
                House / flat no.
                <input
                  autoComplete="address-line1"
                  required
                  value={address.house}
                  onChange={(e) => setAddress({ ...address, house: e.target.value })}
                  className={input}
                />
              </label>
              <label className="text-xs font-bold uppercase">
                Street / area
                <input
                  autoComplete="address-line2"
                  required
                  value={address.street}
                  onChange={(e) => setAddress({ ...address, street: e.target.value })}
                  className={input}
                />
              </label>
              <label className="text-xs font-bold uppercase">
                City
                <input
                  autoComplete="address-level2"
                  required
                  value={address.city}
                  onChange={(e) => setAddress({ ...address, city: e.target.value })}
                  className={input}
                />
              </label>
              <label className="text-xs font-bold uppercase">
                State
                <input
                  autoComplete="address-level1"
                  required
                  value={address.state}
                  onChange={(e) => setAddress({ ...address, state: e.target.value })}
                  className={input}
                />
              </label>
              <Button type="submit" className="mt-2 uppercase sm:col-span-2">
                Continue to payment
              </Button>
            </form>
          ) : (
            <div className="mt-7 space-y-5">
              <div className="border p-4 text-sm">
                <p className="font-bold uppercase">Delivering to {address.fullName}</p>
                <p className="mt-2 text-muted-foreground">
                  {address.house}, {address.street}, {address.city}, {address.state} —{" "}
                  {address.pincode}
                </p>
                <p className="mt-1 text-muted-foreground">+91 {address.phone}</p>
                <button
                  className="mt-3 text-xs font-bold uppercase underline"
                  onClick={() => setStep(1)}
                >
                  Edit address
                </button>
              </div>
              <fieldset className="space-y-3">
                <legend className="mb-3 text-xs font-bold uppercase">Choose payment method</legend>
                <label className="flex cursor-pointer items-start gap-3 border p-4">
                  <input
                    type="radio"
                    name="payment"
                    value="UPI"
                    checked={paymentMethod === "UPI"}
                    onChange={() => setPaymentMethod("UPI")}
                    className="mt-1 accent-current"
                  />
                  <span>
                    <b className="text-sm uppercase">UPI</b>
                    <span className="mt-1 block text-xs text-muted-foreground">
                      Pay using your UPI app or VPA.
                    </span>
                  </span>
                </label>
                {paymentMethod === "UPI" && (
                  <label className="block text-xs font-bold uppercase">
                    Your UPI ID
                    <input
                      required
                      placeholder="name@bank"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      className={input}
                    />
                  </label>
                )}
                <label className="flex cursor-pointer items-start gap-3 border p-4">
                  <input
                    type="radio"
                    name="payment"
                    value="COD"
                    checked={paymentMethod === "COD"}
                    onChange={() => setPaymentMethod("COD")}
                    className="mt-1 accent-current"
                  />
                  <span>
                    <b className="text-sm uppercase">Cash on delivery</b>
                    <span className="mt-1 block text-xs text-muted-foreground">
                      Pay when your order arrives.
                    </span>
                  </span>
                </label>
              </fieldset>
              <Button
                className="w-full uppercase"
                disabled={
                  order.isPending ||
                  lines.some((line) => !line.product) ||
                  (paymentMethod === "UPI" && !upiId.trim())
                }
                onClick={() => order.mutate()}
              >
                {order.isPending ? "Placing order…" : `Confirm order · ${inr(total)}`}
              </Button>
              {order.isError && (
                <p role="alert" className="text-sm text-destructive">
                  Couldn't place your order: {order.error.message}
                </p>
              )}
            </div>
          )}
        </section>
        <aside className="h-fit border p-5">
          <h2 className="font-display text-2xl uppercase">Order summary</h2>
          <div className="my-4 divide-y border-y">
            {lines.map((line) => (
              <div key={line.id} className="flex gap-3 py-3 text-sm">
                {line.product && (
                  <img
                    src={line.product.image_url}
                    alt={line.product.name}
                    className="size-14 bg-muted object-cover"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{line.product?.name ?? "Unavailable item"}</p>
                  <p className="text-xs text-muted-foreground">
                    Size {line.size} · Qty {line.quantity}
                  </p>
                </div>
                <span>{line.product ? inr(line.product.price * line.quantity) : "—"}</span>
              </div>
            ))}
          </div>
          <div className="flex justify-between text-sm">
            <span>Subtotal</span>
            <span>{inr(total)}</span>
          </div>
          <div className="mt-2 flex justify-between text-sm">
            <span>Shipping</span>
            <span>Free</span>
          </div>
          <div className="mt-4 flex justify-between border-t pt-4 font-bold uppercase">
            <span>Total</span>
            <span>{inr(total)}</span>
          </div>
        </aside>
      </main>
    </div>
  );
}
