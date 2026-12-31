import type { Metadata } from "next";

import { ProductFilters } from "@/components/product-filters";
import { LoadMoreProducts } from "@/components/load-more-products";
import { getCategories, getProducts, type ProductQuery } from "@/lib/catalogue";
import { flattenCategories } from "@/lib/categories";
import { NO_INDEX, pageMetadata } from "@/lib/site";

export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function pick(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

const SHOP_TITLE = "Shop fresh Nigerian ingredients & meal kits";
const SHOP_DESCRIPTION =
  "Browse fresh foodstuff, spices, staples, protein and ready-to-cook meal kits. Filter by category and add to your cart.";

export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const sp = await searchParams;
  const category = pick(sp.category);
  const storage = pick(sp.storage);
  const isFrozenOrFresh = storage === "frozen" || storage === "chilled";

  // Searches, sorts and type filters are endless near-duplicates of the shop page.
  if (pick(sp.search) || pick(sp.sort) || pick(sp.type)) {
    return { ...pageMetadata({ title: SHOP_TITLE, description: SHOP_DESCRIPTION, path: "/products" }), ...NO_INDEX };
  }

  // Category and fresh/frozen views are real landing pages, e.g. frozen protein.
  if (category) {
    const categories = await getCategories().catch(() => []);
    const name = flattenCategories(categories).find((c) => c.slug === category)?.name;
    if (name) {
      const kind = storage === "frozen" ? "Frozen " : storage === "chilled" ? "Fresh " : "";
      const label = `${kind}${kind ? name.toLowerCase() : name}`;
      const query = `category=${category}${isFrozenOrFresh ? `&storage=${storage}` : ""}`;
      return pageMetadata({
        title: `${label} delivered in Nigeria`,
        description: `Shop ${label.toLowerCase()} on NaijaFresh, cleaned, hygienically packed and delivered to your door.`,
        path: `/products?${query}`,
      });
    }
  }

  return pageMetadata({ title: SHOP_TITLE, description: SHOP_DESCRIPTION, path: "/products" });
}

export default async function ProductsPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const search = pick(sp.search);
  const category = pick(sp.category);
  const type = pick(sp.type) as "ingredient" | "meal_kit" | "food_pack" | undefined;
  const sort = pick(sp.sort) as "newest" | "price_asc" | "price_desc" | "name" | undefined;
  const storageParam = pick(sp.storage);
  const storage = storageParam === "frozen" || storageParam === "chilled" ? storageParam : undefined;

  // "Fresh" lists what carries the Fresh badge, which includes produce kept at room temperature.
  const query: ProductQuery = {
    search,
    category,
    type,
    sort,
    per_page: 48,
    ...(storage === "chilled" ? { tag: "fresh" } : { storage }),
  };
  const [categories, result] = await Promise.all([getCategories(), getProducts(query)]);

  return (
    <div className="group container-page py-8">
      <header className="mb-6">
        <h1 className="text-2xl font-bold text-brand-800">
          {search ? `Results for “${search}”` : "Shop"}
        </h1>
        <p className="mt-1 text-sm text-ink-soft">
          {result.meta.total} {result.meta.total === 1 ? "product" : "products"}
        </p>
      </header>

      <ProductFilters categories={categories} />

      <div className="mt-6 transition-opacity group-has-[[data-pending]]:opacity-40">
        <LoadMoreProducts key={JSON.stringify(query)} first={result} query={query} />
      </div>
    </div>
  );
}
