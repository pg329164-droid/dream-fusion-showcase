import { beforeEach, describe, expect, it, vi } from "vitest";

const { getUser, from, query } = vi.hoisted(() => {
  const query = {
    select: vi.fn(),
    eq: vi.fn(),
    maybeSingle: vi.fn(),
    update: vi.fn(),
    insert: vi.fn(),
  };
  query.select.mockReturnValue(query);
  query.eq.mockReturnValue(query);
  query.update.mockReturnValue(query);
  return { getUser: vi.fn(), from: vi.fn(() => query), query };
});

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { auth: { getUser }, from },
}));

import { addProductToCart } from "../lib/cart";

describe("addProductToCart", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getUser.mockResolvedValue({
      data: { user: { id: "customer-1" } },
      error: null,
    });
    from.mockReturnValue(query);
  });

  it("does not write a cart item for a signed-out visitor", async () => {
    getUser.mockResolvedValue({ data: { user: null }, error: null });

    await expect(addProductToCart("product-1", "XL")).resolves.toBeNull();
    expect(from).not.toHaveBeenCalled();
  });

  it("inserts a selected size for a signed-in customer", async () => {
    query.maybeSingle.mockResolvedValue({ data: null, error: null });
    query.insert.mockResolvedValue({ error: null });

    await expect(addProductToCart("product-1", "XXL")).resolves.toBe("customer-1");
    expect(query.insert).toHaveBeenCalledWith({
      user_id: "customer-1",
      product_id: "product-1",
      size: "XXL",
    });
  });

  it("increments an existing product and size in the cart", async () => {
    query.maybeSingle.mockResolvedValue({ data: { id: "line-1", quantity: 2 }, error: null });
    query.eq.mockReturnValue(query);

    await addProductToCart("product-1", "M");

    expect(query.update).toHaveBeenCalledWith({ quantity: 3 });
    expect(query.eq).toHaveBeenCalledWith("id", "line-1");
  });
});
