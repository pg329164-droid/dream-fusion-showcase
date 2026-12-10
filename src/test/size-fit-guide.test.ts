import { describe, expect, it } from "vitest";
import { recommendSize } from "../lib/size-fit";

describe("recommendSize", () => {
  it("uses body measurements and silhouette preference", () => {
    expect(recommendSize(172, 68, "Oversized", ["S", "M", "L", "XL"])).toBe("M");
    expect(recommendSize(190, 100, "Ultra-boxy", ["S", "M", "L", "XL"])).toBe("XL");
  });

  it("chooses the nearest size that is actually available", () => {
    expect(recommendSize(172, 68, "Relaxed", ["M", "L"])).toBe("M");
    expect(recommendSize(172, 68, "Oversized", [])).toBeNull();
  });
});
