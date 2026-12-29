import { ProductCard } from "@/components/product-card";
import { EmptyState } from "@/components/ui/states";
import { PRODUCT_GRID } from "@/lib/product-grid";
import type { Product } from "@/lib/types";

export function ProductGrid({ products }: { products: Product[] }) {
  if (products.length === 0) {
    return (
      <EmptyState
        title="No products found"
        description="Try a different search or category."
        action={{ href: "/products", label: "Clear filters" }}
      />
    );
  }

  return (
    <div className={PRODUCT_GRID}>
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}
