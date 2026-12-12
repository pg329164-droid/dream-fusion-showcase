import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type Dispatch, type SetStateAction } from "react";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader } from "../../components/SiteHeader";
import { db } from "../../lib/db";
import {
  MAX_IMAGES,
  SECTIONS,
  SIZES,
  inr,
  primaryCategory,
  productsQuery,
  type Product,
} from "../../lib/products";
import { SETTING_LABELS, settingsQuery, uploadImage, type Settings } from "../../lib/settings";
import { toast } from "sonner";
import type { Json } from "@/integrations/supabase/types";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title: "Admin — Dream Fusion" },
      {
        name: "description",
        content: "Manage Dream Fusion products, website text, photos and customer orders.",
      },
      { property: "og:title", content: "Admin — Dream Fusion" },
      {
        property: "og:description",
        content: "Manage Dream Fusion products, website text, photos and customer orders.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Admin,
});

const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "") +
  "-" +
  Math.random().toString(36).slice(2, 6);

function Admin() {
  const isAdmin = useQuery({
    queryKey: ["is-admin"],
    queryFn: async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      const { data } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user!.id)
        .eq("role", "admin")
        .maybeSingle();
      return !!data;
    },
  });
  if (isAdmin.isPending)
    return (
      <Shell>
        <p>Loading…</p>
      </Shell>
    );
  if (!isAdmin.data)
    return (
      <Shell>
        <p>
          This account doesn't have admin access.{" "}
          <Link to="/" className="underline">
            Go home
          </Link>
        </p>
      </Shell>
    );
  return (
    <Shell>
      <SiteText />
      <ProductForm />
      <ManageProducts />
      <Orders />
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <div className="mx-auto max-w-5xl space-y-14 px-4 py-10">
        <h1 className="font-display text-5xl uppercase">Admin</h1>
        {children}
      </div>
    </div>
  );
}

const EMPTY = {
  name: "",
  price: "",
  mrp: "",
  color: "",
  stock: "20",
  description: "",
  tag: "",
};

function MultiImagePicker({
  images,
  onChange,
}: {
  images: string[];
  onChange: Dispatch<SetStateAction<string[]>>;
}) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const room = MAX_IMAGES - images.length;

  async function addFiles(files: File[]) {
    const picked = files.slice(0, room);
    setBusy(true);
    setErr(files.length > room ? `Only ${MAX_IMAGES} photos per product, extra files were skipped.` : "");
    const added: string[] = [];
    try {
      for (const file of picked) added.push(await uploadImage(file));
    } catch (x) {
      setErr(x instanceof Error ? x.message : "Upload failed");
    }
    if (added.length) onChange((cur) => [...cur, ...added].slice(0, MAX_IMAGES));
    setBusy(false);
  }

  return (
    <div className="md:col-span-2">
      <span className="text-xs font-bold uppercase">
        Product photos ({images.length}/{MAX_IMAGES})
      </span>
      <p className="mt-1 text-[10px] normal-case text-muted-foreground">
        The cover photo is shown first on cards and the product page. Customers can open every photo.
      </p>
      <ul className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-5">
        {images.map((url, i) => (
          <li key={url} className="space-y-1">
            <div
              className={`relative aspect-square overflow-hidden border bg-muted ${i === 0 ? "border-primary" : "border-border"}`}
            >
              <img src={url} alt={`Product photo ${i + 1}`} className="size-full object-cover" />
              {i === 0 && (
                <span className="absolute left-1 top-1 bg-primary px-1.5 py-0.5 text-[9px] font-bold uppercase text-primary-foreground">
                  Cover
                </span>
              )}
              <button
                type="button"
                aria-label={`Remove photo ${i + 1}`}
                onClick={() => onChange((cur) => cur.filter((_, j) => j !== i))}
                className="absolute right-1 top-1 grid size-6 place-items-center bg-background/90 text-sm font-bold hover:text-destructive"
              >
                ×
              </button>
            </div>
            {i === 0 ? (
              <span className="block py-1 text-center text-[9px] font-bold uppercase text-muted-foreground">
                Primary
              </span>
            ) : (
              <button
                type="button"
                onClick={() => onChange((cur) => [cur[i], ...cur.filter((_, j) => j !== i)])}
                className="w-full border px-1 py-1 text-[9px] font-bold uppercase hover:border-primary"
              >
                Make cover
              </button>
            )}
          </li>
        ))}
        {room > 0 && (
          <li>
            <label className="grid aspect-square cursor-pointer place-items-center border border-dashed p-2 text-center text-[10px] font-bold uppercase focus-within:ring-2 focus-within:ring-ring hover:border-primary">
              {busy ? "Uploading…" : images.length ? "+ Add more" : "+ Add photos"}
              <input
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                disabled={busy}
                onChange={(e) => {
                  const files = Array.from(e.target.files ?? []);
                  e.target.value = "";
                  if (files.length) void addFiles(files);
                }}
              />
            </label>
          </li>
        )}
      </ul>
      {err && <p className="mt-2 text-xs normal-case text-destructive">{err}</p>}
    </div>
  );
}

function PhotoPicker({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (url: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  return (
    <div className="text-xs font-bold uppercase">
      {label}
      <div className="mt-1 flex items-center gap-3">
        {value ? (
          <img src={value} alt="" className="size-16 shrink-0 bg-muted object-cover" />
        ) : (
          <div className="size-16 shrink-0 bg-muted" />
        )}
        <label className="cursor-pointer border px-4 py-2">
          {busy ? "Uploading…" : value ? "Change photo" : "Upload photo"}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            disabled={busy}
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              setBusy(true);
              setErr("");
              try {
                onChange(await uploadImage(file));
              } catch (x) {
                setErr(x instanceof Error ? x.message : "Upload failed");
              }
              setBusy(false);
              e.target.value = "";
            }}
          />
        </label>
      </div>
      {err && <p className="mt-1 normal-case text-destructive">{err}</p>}
    </div>
  );
}

function ProductForm({ edit, onDone }: { edit?: Product; onDone?: () => void }) {
  const qc = useQueryClient();
  const [f, setF] = useState(
    edit
      ? {
          name: edit.name,
          price: String(edit.price),
          mrp: String(edit.mrp),
          color: edit.color,
          stock: String(edit.stock),
          description: edit.description,
          tag: edit.tag,
        }
      : EMPTY,
  );
  const [sizes, setSizes] = useState<string[]>(edit ? edit.sizes : ["M", "L"]);
  const [images, setImages] = useState<string[]>(edit ? edit.images : []);
  const [sections, setSections] = useState<string[]>(
    edit
      ? SECTIONS.filter((s) => edit.sections.some((x) => x.trim().toLowerCase() === s.toLowerCase()))
      : [],
  );
  const m = useMutation({
    mutationFn: async () => {
      const price = Number(f.price);
      const row = {
        name: f.name,
        price,
        mrp: Number(f.mrp) || price,
        // The first photo is the cover; image_url mirrors it for the cart, orders and menus.
        image_url: images[0] ?? "",
        images,
        color: f.color,
        stock: Number(f.stock) || 0,
        description: f.description,
        tag: f.tag,
        sections,
        category: primaryCategory(sections),
        sizes,
      };
      const { error } = edit
        ? await db.from("products").update(row).eq("id", edit.id)
        : await db.from("products").insert({ ...row, slug: slugify(f.name) });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: productsQuery.queryKey });
      if (!edit) {
        setF(EMPTY);
        setImages([]);
        setSections([]);
      }
      onDone?.();
    },
  });
  const input = "mt-1 w-full border bg-background px-3 py-2 text-sm font-normal normal-case";
  const field = (k: keyof typeof f, label: string, type = "text", required = false) => (
    <label className="block text-xs font-bold uppercase">
      {label}
      <input
        type={type}
        required={required}
        value={f[k]}
        onChange={(e) => setF({ ...f, [k]: e.target.value })}
        className={input}
      />
    </label>
  );
  return (
    <section>
      {!edit && <h2 className="mb-4 font-display text-3xl uppercase">Add product</h2>}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          m.mutate();
        }}
        className="grid gap-4 md:grid-cols-2"
      >
        {field("name", "Title", "text", true)}
        {field("color", "Color")}
        <fieldset className="md:col-span-2">
          <legend className="text-xs font-bold uppercase">
            Sections &amp; categories (pick at least one)
          </legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {SECTIONS.map((s) => {
              const on = sections.includes(s);
              return (
                <label
                  key={s}
                  className={`cursor-pointer border px-3 py-2 text-xs font-bold uppercase focus-within:ring-2 focus-within:ring-ring ${on ? "border-primary bg-primary text-primary-foreground" : "hover:border-primary"}`}
                >
                  <input
                    type="checkbox"
                    className="sr-only"
                    checked={on}
                    onChange={() =>
                      setSections((cur) =>
                        SECTIONS.filter((x) => (x === s ? !on : cur.includes(x))),
                      )
                    }
                  />
                  {s}
                </label>
              );
            })}
          </div>
          <p className="mt-1 text-[10px] font-normal normal-case text-muted-foreground">
            The product shows up in every section you tick, and only in those.
          </p>
        </fieldset>
        <MultiImagePicker images={images} onChange={setImages} />
        {field("price", "Price (₹)", "number", true)}
        {field("mrp", "Original price (₹, optional)", "number")}
        {field("stock", "Stock", "number")}
        {field("tag", "Tag (e.g. Bestseller, New)")}
        <div className="md:col-span-2">
          <span className="text-xs font-bold uppercase">Available sizes</span>
          <div className="mt-2 flex gap-2">
            {SIZES.map((s) => (
              <button
                type="button"
                key={s}
                onClick={() =>
                  setSizes(sizes.includes(s) ? sizes.filter((x) => x !== s) : [...sizes, s])
                }
                className={`size-11 border text-sm font-bold ${sizes.includes(s) ? "border-primary bg-primary text-primary-foreground" : ""}`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
        <label className="block text-xs font-bold uppercase md:col-span-2">
          Description
          <textarea
            value={f.description}
            onChange={(e) => setF({ ...f, description: e.target.value })}
            className={input}
            rows={3}
          />
        </label>
        <div className="md:col-span-2">
          <button
            disabled={m.isPending || sizes.length === 0 || images.length === 0 || sections.length === 0}
            className="bg-primary px-8 py-3 text-sm font-bold uppercase text-primary-foreground disabled:opacity-50"
          >
            {m.isPending ? "Saving…" : edit ? "Save changes" : "Add product"}
          </button>
          {onDone && (
            <button
              type="button"
              onClick={onDone}
              className="ml-3 border px-6 py-3 text-sm font-bold uppercase"
            >
              Cancel
            </button>
          )}
          {m.isSuccess && !edit && <span className="ml-4 text-sm">Product added ✓</span>}
          {m.isError && <span className="ml-4 text-sm text-destructive">{m.error.message}</span>}
        </div>
      </form>
    </section>
  );
}

function SiteText() {
  const qc = useQueryClient();
  const q = useQuery(settingsQuery);
  const [draft, setDraft] = useState<Settings | null>(null);
  const v = draft ?? q.data;
  const m = useMutation({
    mutationFn: async (s: Settings) => {
      const rows = Object.entries(s).map(([key, value]) => ({ key, value }));
      const { error } = await supabase.from("site_settings").upsert(rows);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: settingsQuery.queryKey });
      setDraft(null);
    },
  });
  const saveBanner = useMutation({
    mutationFn: async (url: string) => {
      const { error } = await supabase.from("site_settings").upsert({ key: "hero_image", value: url });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: settingsQuery.queryKey });
      toast.success("Banner photo updated");
    },
    onError: (error) => toast.error(`Couldn't save banner photo: ${error.message}`),
  });
  if (!v) return <p>Loading…</p>;
  return (
    <section>
      <h2 className="mb-4 font-display text-3xl uppercase">Brand & website text</h2>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          m.mutate(v);
        }}
        className="grid gap-4 md:grid-cols-2"
      >
        <div className="md:col-span-2">
          <PhotoPicker
            label="Banner photo"
            value={v.hero_image}
            onChange={(url) => {
              setDraft({ ...v, hero_image: url });
              saveBanner.mutate(url);
            }}
          />
        </div>
        {(Object.keys(SETTING_LABELS) as (keyof Settings)[])
          .filter((k) => k !== "hero_image")
          .map((k) => (
            <label key={k} className="block text-xs font-bold uppercase">
              {SETTING_LABELS[k]}
              <input
                value={v[k]}
                onChange={(e) => setDraft({ ...v, [k]: e.target.value })}
                className="mt-1 w-full border bg-background px-3 py-2 text-sm font-normal normal-case"
              />
            </label>
          ))}
        <div className="md:col-span-2">
          <button
            disabled={m.isPending}
            className="bg-primary px-8 py-3 text-sm font-bold uppercase text-primary-foreground disabled:opacity-50"
          >
            {m.isPending ? "Saving…" : "Save text"}
          </button>
          {m.isSuccess && <span className="ml-4 text-sm">Saved ✓</span>}
          {m.isError && <span className="ml-4 text-sm text-destructive">{m.error.message}</span>}
        </div>
      </form>
    </section>
  );
}

function ManageProducts() {
  const qc = useQueryClient();
  const q = useQuery(productsQuery);
  const [editing, setEditing] = useState<string | null>(null);
  const del = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("products").delete().eq("id", id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: productsQuery.queryKey }),
  });
  return (
    <section>
      <h2 className="mb-4 font-display text-3xl uppercase">All products</h2>
      {del.isError && (
        <p className="mb-3 text-sm text-destructive">Couldn't delete: {del.error.message}</p>
      )}
      <div className="divide-y border">
        {q.data?.map((p) => (
          <div key={p.id} className="p-3">
            <div className="flex items-center gap-4">
              <img src={p.image_url} alt="" className="size-14 shrink-0 bg-muted object-cover" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold">{p.name}</p>
                <p className="text-sm text-muted-foreground">
                  {inr(p.price)} · {p.sizes.join(", ")} · stock {p.stock} · {p.images.length}{" "}
                  {p.images.length === 1 ? "photo" : "photos"}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {p.sections.join(" · ") || "No section assigned"}
                </p>
              </div>
              <button
                onClick={() => setEditing(editing === p.id ? null : p.id)}
                className="border px-4 py-2 text-xs font-bold uppercase"
              >
                Edit
              </button>
              <button
                onClick={() => {
                  if (confirm(`Delete "${p.name}"?`)) del.mutate(p.id);
                }}
                className="border border-destructive px-4 py-2 text-xs font-bold uppercase text-destructive"
              >
                Delete
              </button>
            </div>
            {editing === p.id && (
              <div className="mt-4">
                <ProductForm edit={p} onDone={() => setEditing(null)} />
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

function Orders() {
  const [filter, setFilter] = useState("All");
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["admin-orders"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw new Error(error.message);
      return data;
    },
  });
  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { data, error } = await supabase
        .from("orders")
        .update({ status })
        .eq("id", id)
        .select("id")
        .single();
      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: async (_data, variables) => {
      toast.success(`Order status updated to ${variables.status}`);
      await qc.invalidateQueries({ queryKey: ["admin-orders"] });
      await qc.invalidateQueries({ queryKey: ["customer-orders"] });
    },
    onError: (error) => toast.error(`Couldn't update order status: ${error.message}`),
  });
  const filters = ["All", "Processing", "Shipped", "Delivered", "Cancelled"];
  const visibleOrders =
    q.data?.filter((order) => filter === "All" || order.status === filter) ?? [];
  return (
    <section>
      <h2 className="mb-4 font-display text-3xl uppercase">Order management</h2>
      <div
        role="tablist"
        aria-label="Filter orders by status"
        className="mb-5 flex flex-wrap gap-2"
      >
        {filters.map((status) => (
          <button
            key={status}
            role="tab"
            aria-selected={filter === status}
            onClick={() => setFilter(status)}
            className={`border px-4 py-2 text-xs font-bold uppercase ${filter === status ? "border-primary bg-primary text-primary-foreground" : "hover:border-primary"}`}
          >
            {status}
          </button>
        ))}
      </div>
      {q.isPending ? (
        <p>Loading…</p>
      ) : q.isError ? (
        <p className="text-destructive">Couldn't load orders.</p>
      ) : q.data.length === 0 ? (
        <p className="text-muted-foreground">No orders yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1000px] text-left text-sm">
            <thead className="border-b text-xs uppercase">
              <tr>
                <th className="py-2">Order / date</th>
                <th>Customer</th>
                <th>Delivery address</th>
                <th>Items</th>
                <th>Total / payment</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {visibleOrders.map((o) => {
                const address =
                  typeof o.address === "object" && o.address !== null && !Array.isArray(o.address)
                    ? o.address
                    : {};
                const addressParts = [
                  address["house"],
                  address["street"],
                  address["city"],
                  address["state"],
                  address["pincode"],
                ].filter((part): part is string => typeof part === "string" && Boolean(part));
                const items = Array.isArray(o.items)
                  ? o.items.flatMap((value) => {
                      if (typeof value !== "object" || value === null || Array.isArray(value))
                        return [];
                      const item = value as { [key: string]: Json | undefined };
                      if (
                        typeof item["name"] !== "string" ||
                        typeof item["size"] !== "string" ||
                        typeof item["quantity"] !== "number"
                      )
                        return [];
                      return [`${item["name"]} · ${item["size"]} × ${item["quantity"]}`];
                    })
                  : [];
                return (
                  <tr key={o.id} className="border-b">
                    <td className="py-3">
                      <p className="font-mono text-xs font-bold">
                        #{o.id.slice(0, 8).toUpperCase()}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {new Date(o.created_at).toLocaleDateString("en-IN")}
                      </p>
                    </td>
                    <td>
                      <p className="font-bold">{o.customer_name || "Customer"}</p>
                      <p className="text-xs text-muted-foreground">{o.phone}</p>
                    </td>
                    <td className="max-w-48 whitespace-normal text-xs">
                      {addressParts.join(", ") || "Address unavailable"}
                    </td>
                    <td className="max-w-56 whitespace-normal text-xs">
                      {items.length ? items.join("; ") : "No item details"}
                    </td>
                    <td>
                      <p className="font-bold">{inr(o.total)}</p>
                      <p className="text-xs uppercase text-muted-foreground">{o.payment_method}</p>
                    </td>
                    <td>
                      <div className="space-y-2">
                        <span className="block text-xs font-bold uppercase">{o.status}</span>
                        <label className="sr-only" htmlFor={`order-status-${o.id}`}>
                          Update status for order {o.id.slice(0, 8)}
                        </label>
                        <select
                          id={`order-status-${o.id}`}
                          value={o.status}
                          disabled={updateStatus.isPending}
                          onChange={(event) =>
                            updateStatus.mutate({ id: o.id, status: event.target.value })
                          }
                          className="border bg-background px-2 py-2 text-xs uppercase"
                        >
                          {["Processing", "Shipped", "Delivered", "Cancelled"].map((status) => (
                            <option key={status} value={status}>
                              {status}
                            </option>
                          ))}
                        </select>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {filter !== "All" && visibleOrders.length === 0 && (
            <p className="py-5 text-sm text-muted-foreground">No {filter.toLowerCase()} orders.</p>
          )}
        </div>
      )}
    </section>
  );
}
