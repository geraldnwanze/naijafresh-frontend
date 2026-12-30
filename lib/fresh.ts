import type { Product } from "./types";

/** Fresh is a product tag, so staff can set it on the product form. Frozen wins. */
export function isFresh(product: Pick<Product, "tags" | "is_frozen">): boolean {
  return !product.is_frozen && (product.tags ?? []).some((tag) => tag.toLowerCase() === "fresh");
}
