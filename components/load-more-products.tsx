"use client";

import { useState } from "react";

import { ProductGrid } from "@/components/product-grid";
import { Button } from "@/components/ui/button";
import { getProducts, type ProductQuery } from "@/lib/catalogue";
import type { Paginated, Product } from "@/lib/types";

/**
 * The first page of products, with a button that adds the next one below it.
 * Give it a `key` built from the query, so changing a filter starts again.
 */
export function LoadMoreProducts({ first, query }: { first: Paginated<Product>; query: ProductQuery }) {
  const [more, setMore] = useState<Product[]>([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  // A product added while browsing can push one onto the next page; show it once.
  const seen = new Set(first.data.map((product) => product.id));
  const products = [...first.data, ...more.filter((product) => !seen.has(product.id))];

  async function loadMore() {
    setLoading(true);
    setFailed(false);
    try {
      const next = await getProducts({ ...query, page: page + 1 });
      setMore((current) => [...current, ...next.data]);
      setPage(page + 1);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <ProductGrid products={products} />
      {page < first.meta.last_page && (
        <div className="mt-6 flex flex-col items-center gap-2">
          <p className="text-xs text-ink-soft">
            Showing {products.length} of {first.meta.total}
          </p>
          <Button variant="outline" onClick={loadMore} disabled={loading}>
            {loading ? "Loading…" : "Load more"}
          </Button>
          {failed && (
            <p role="alert" className="text-xs font-medium text-rose-600">
              Couldn&apos;t load more products. Please try again.
            </p>
          )}
        </div>
      )}
    </>
  );
}
