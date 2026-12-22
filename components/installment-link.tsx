import Link from "next/link";

import { cn, formatNaira } from "@/lib/format";
import type { Product } from "@/lib/types";

/**
 * Says a pack can be paid off monthly, wherever it could otherwise only be added
 * to the cart, and leads to the plan picker. Renders nothing for other products.
 */
export function InstallmentLink({ product, className }: { product: Product; className?: string }) {
  const options = product.installment_options ?? [];
  if (options.length === 0 || !product.in_stock) return null;

  const lowest = Math.min(...options.map((option) => option.monthly_kobo));

  return (
    <Link
      href={`/products/${product.slug}#installments`}
      className={cn("text-sm font-semibold text-brand-700 hover:underline", className)}
    >
      🐖 Or pay monthly from {formatNaira(lowest)}
    </Link>
  );
}
