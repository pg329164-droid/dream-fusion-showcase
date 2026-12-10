import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader } from "@/components/SiteHeader";
import { Button } from "@/components/ui/button";
import { inr } from "@/lib/products";
import type { Json } from "@/integrations/supabase/types";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/orders")({
  head: () => ({ meta: [{ title: "My Orders — Dream Fusion" }, { name: "robots", content: "noindex" }] }),
  component: MyOrders,
});

type OrderItem = { name: string; size: string; quantity: number; price: number; image_url: string };
type Address = { pincode: string; house: string; street: string; city: string; state: string };

function objectValue(value: Json): Record<string, Json | undefined> {
  return typeof value === "object" && value !== null && !Array.isArray(value) ? value : {};
}

function orderItems(value: Json): OrderItem[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry) => {
    const item = objectValue(entry);
    if (
      typeof item.name !== "string" ||
      typeof item.size !== "string" ||
      typeof item.quantity !== "number" ||
      typeof item.price !== "number"
    )
      return [];
    return [
      {
        name: item.name,
        size: item.size,
        quantity: item.quantity,
        price: item.price,
        image_url: typeof item.image_url === "string" ? item.image_url : "",
      },
    ];
  });
}

function addressText(value: Json): string {
  const address = objectValue(value) as Address;
  return [address.house, address.street, address.city, address.state, address.pincode]
    .filter((part): part is string => typeof part === "string" && part.length > 0)
    .join(", ");
}

function statusStyle(status: string) {
  if (status === "Delivered") return "bg-brand text-foreground";
  if (status === "Cancelled") return "bg-muted text-muted-foreground";
  if (status === "Shipped") return "bg-blue-100 text-blue-900";
  return "bg-amber-100 text-amber-900";
}

function MyOrders() {
  const [userId, setUserId] = useState("");
  const [authError, setAuthError] = useState("");
  const qc = useQueryClient();
  useEffect(() => {
    supabase.auth.getUser().then(({ data, error }) => {
      if (error) {
        setAuthError(error.message);
        toast.error(`Couldn't load your account: ${error.message}`);
      } else if (data.user) setUserId(data.user.id);
      else setAuthError("Your session has expired. Please sign in again.");
    });
  }, []);

  const orders = useQuery({
    queryKey: ["customer-orders", userId],
    enabled: Boolean(userId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });
      if (error) throw new Error(error.message);
      return data;
    },
    refetchInterval: 15_000,
  });
  const cancel = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.rpc("cancel_order", { p_order_id: id });
      if (error) throw new Error(error.message);
    },
    onSuccess: async () => {
      toast.success("Order cancelled");
      await qc.invalidateQueries({ queryKey: ["customer-orders", userId] });
    },
    onError: (error) => toast.error(`Couldn't cancel order: ${error.message}`),
  });

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-5xl px-4 py-10">
        <p className="text-xs font-bold uppercase text-muted-foreground">
          Your account / Order history
        </p>
        <h1 className="mt-2 font-display text-5xl uppercase">My Orders</h1>
        {authError ? (
          <p role="alert" className="py-12 text-sm text-destructive">
            Couldn't verify your account: {authError}
          </p>
        ) : orders.isPending ? (
          <p className="py-12 text-sm text-muted-foreground">Loading your orders…</p>
        ) : orders.isError ? (
          <p role="alert" className="py-12 text-sm text-destructive">
            Couldn't load orders: {orders.error.message}
          </p>
        ) : orders.data.length === 0 ? (
          <div className="py-12">
            <p className="text-muted-foreground">
              No orders yet. Your next favourite tee is waiting.
            </p>
            <Button asChild variant="link" className="px-0">
              <Link to="/shop">Shop the collection</Link>
            </Button>
          </div>
        ) : (
          <div className="mt-7 space-y-5">
            {orders.data.map((order) => {
              const items = orderItems(order.items);
              const canCancel = ["Processing", "Confirmed"].includes(order.status);
              const address = addressText(order.address);
              return (
                <article key={order.id} className="border p-4 md:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b pb-4">
                    <div>
                      <p className="font-mono text-xs font-bold">
                        ORDER #{order.id.slice(0, 8).toUpperCase()}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {new Date(order.created_at).toLocaleDateString("en-IN", {
                          dateStyle: "long",
                        })}
                      </p>
                    </div>
                    <span
                      className={`px-3 py-1 text-xs font-bold uppercase ${statusStyle(order.status)}`}
                    >
                      {order.status}
                    </span>
                  </div>
                  <div className="divide-y">
                    {items.map((item, index) => (
                      <div key={`${item.name}-${index}`} className="flex items-center gap-3 py-3">
                        {item.image_url && (
                          <img
                            src={item.image_url}
                            alt={item.name}
                            className="size-14 bg-muted object-cover"
                          />
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="font-bold uppercase">{item.name}</p>
                          <p className="text-xs text-muted-foreground">
                            Size {item.size} · Qty {item.quantity}
                          </p>
                        </div>
                        <span className="text-sm">{inr(item.price * item.quantity)}</span>
                      </div>
                    ))}
                  </div>
                  <div className="grid gap-4 border-t pt-4 text-sm sm:grid-cols-2">
                    <div>
                      <p className="text-xs font-bold uppercase text-muted-foreground">
                        Delivery address
                      </p>
                      <p className="mt-1">
                        {order.customer_name} · +91 {order.phone}
                      </p>
                      <p className="text-muted-foreground">{address || "Address unavailable"}</p>
                    </div>
                    <div className="sm:text-right">
                      <p className="text-xs font-bold uppercase text-muted-foreground">
                        Payment · {order.payment_method}
                      </p>
                      <p className="mt-1 font-bold">Total {inr(order.total)}</p>
                      {order.payment_method === "UPI" && order.upi_id && (
                        <p className="text-xs text-muted-foreground">{order.upi_id}</p>
                      )}
                    </div>
                  </div>
                  {canCancel && (
                    <div className="mt-4 flex justify-end">
                      <Button
                        variant="outline"
                        className="border-destructive text-destructive hover:bg-destructive hover:text-destructive-foreground"
                        disabled={cancel.isPending}
                        onClick={() => {
                          if (window.confirm("Cancel this order? This action can't be undone."))
                            cancel.mutate(order.id);
                        }}
                      >
                        {cancel.isPending && cancel.variables === order.id
                          ? "Cancelling…"
                          : "Cancel order"}
                      </Button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
