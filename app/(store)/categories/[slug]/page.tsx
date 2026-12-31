import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { LoadMoreProducts } from "@/components/load-more-products";
import { ApiError } from "@/lib/api";
import { getCategory, getProducts } from "@/lib/catalogue";
import { pageMetadata, summarise } from "@/lib/site";

export const dynamic = "force-dynamic";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  try {
    const category = await getCategory(slug);
    return pageMetadata({
      title: category.name,
      description: summarise(category.description ?? `Shop ${category.name} on NaijaFresh, delivered fresh to your door.`),
      path: `/categories/${category.slug}`,
      image: category.image_url,
    });
  } catch {
    return { title: "Category" };
  }
}

export default async function CategoryPage({ params }: { params: Params }) {
  const { slug } = await params;

  let category;
  try {
    category = await getCategory(slug);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }

  const query = { category: slug, per_page: 48 };
  const products = await getProducts(query);

  return (
    <div className="container-page py-8">
      <header className="mb-6">
        {category.parent && (
          <Link href={`/categories/${category.parent.slug}`} className="text-sm text-ink-soft hover:underline">
            ← {category.parent.name}
          </Link>
        )}
        <h1 className="text-2xl font-bold text-brand-800">{category.name}</h1>
        {category.description && (
          <p className="mt-1 max-w-2xl text-sm text-ink-soft">{category.description}</p>
        )}
        {!!category.children?.length && (
          <nav aria-label={`${category.name} subcategories`} className="mt-4 flex flex-wrap gap-2">
            {category.children.map((child) => (
              <Link
                key={child.id}
                href={`/categories/${child.slug}`}
                className="rounded-full bg-white px-3 py-1.5 text-sm font-medium text-ink-soft ring-1 ring-black/10 hover:text-brand-700"
              >
                {child.name} <span className="text-xs">({child.products_count ?? 0})</span>
              </Link>
            ))}
          </nav>
        )}
      </header>
      <LoadMoreProducts key={slug} first={products} query={query} />
    </div>
  );
}
