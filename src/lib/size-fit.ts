import { SIZES } from "@/lib/products";

type FitPreference = "Relaxed" | "Oversized" | "Ultra-boxy";
const SIZE_RANK: Record<string, number> = { S: 0, M: 1, L: 2, XL: 3, XXL: 4 };

export function recommendSize(
  height: number,
  weight: number,
  fit: FitPreference,
  availableSizes: readonly string[],
) {
  const available = availableSizes.filter((size) => Object.hasOwn(SIZE_RANK, size));
  if (!available.length) return null;

  const weightIndex = weight < 58 ? 0 : weight < 72 ? 1 : weight < 86 ? 2 : weight < 98 ? 3 : 4;
  const heightAdjustment = height >= 185 ? 1 : height <= 160 ? -1 : 0;
  const fitAdjustment = fit === "Relaxed" ? -1 : fit === "Ultra-boxy" ? 1 : 0;
  const targetIndex = Math.max(
    0,
    Math.min(SIZES.length - 1, weightIndex + heightAdjustment + fitAdjustment),
  );

  return available.reduce((closest, size) =>
    Math.abs(SIZE_RANK[size] - targetIndex) < Math.abs(SIZE_RANK[closest] - targetIndex)
      ? size
      : closest,
  );
}
