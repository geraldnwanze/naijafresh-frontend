import type { MetadataRoute } from "next";

import { getCategories, getProducts } from "@/lib/catalogue";
import { flattenCategories } from "@/lib/categories";
import { absoluteUrl } from "@/lib/site";

// Built from the live catalogue on request, so new products show up without a deploy.
export const dynamic = "force-dynamic";

const PAGE_SIZE = 60;
const MAX_PAGES = 20;

async function allProducts() {
  const first = await getProducts({ per_page: PAGE_SIZE, page: 1 });
  const products = [...first.data];
  const lastPage = Math.min(first.meta.last_page, MAX_PAGES);
  const rest = await Promise.all(
    Array.from({ length: Math.max(lastPage - 1, 0) }, (_, i) =>
      getProducts({ per_page: PAGE_SIZE, page: i + 2 }),
    ),
  );
  for (const page of rest) products.push(...page.data);
  return products;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages: MetadataRoute.Sitemap = [
    { url: absoluteUrl("/"), changeFrequency: "daily", priority: 1 },
    { url: absoluteUrl("/products"), changeFrequency: "daily", priority: 0.9 },
    { url: absoluteUrl("/hygiene"), changeFrequency: "monthly", priority: 0.4 },
    { url: absoluteUrl("/returns"), changeFrequency: "monthly", priority: 0.4 },
  ];

  try {
    const [categories, products] = await Promise.all([getCategories(), allProducts()]);

    return [
      ...pages,
      ...flattenCategories(categories).map((category) => ({
        url: absoluteUrl(`/categories/${category.slug}`),
        changeFrequency: "daily" as const,
        priority: 0.8,
      })),
      ...products.map((product) => ({
        url: absoluteUrl(`/products/${product.slug}`),
        changeFrequency: "weekly" as const,
        priority: 0.7,
      })),
    ];
  } catch {
    // The API being down must not break the sitemap for the static pages.
    return pages;
  }
}
