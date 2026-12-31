"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useOptimistic, useTransition } from "react";

import { familyOf } from "@/lib/categories";
import { cn } from "@/lib/format";
import type { Category } from "@/lib/types";

const SORTS = [
  { value: "newest", label: "Newest" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "name", label: "Name A–Z" },
];

// Fresh = kept chilled. Dried and pantry items are in neither, only under "Any".
const STORAGE = [
  { value: "", label: "Any" },
  { value: "chilled", label: "Fresh" },
  { value: "frozen", label: "❄️ Frozen" },
];

const TYPES = [
  { value: "", label: "Everything" },
  { value: "ingredient", label: "Ingredients" },
  { value: "meal_kit", label: "Meal kits" },
  { value: "food_pack", label: "Food packs" },
];

export function ProductFilters({ categories }: { categories: Category[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();
  // The chosen filter shows as selected at once, while the server is still fetching its results.
  const [query, setQuery] = useOptimistic(searchParams.toString());
  const params = new URLSearchParams(query);

  function update(key: string, value: string) {
    const next = new URLSearchParams(query);
    if (value) next.set(key, value);
    else next.delete(key);
    // Subcategories already say fresh or frozen, so that filter is dropped on the way into them.
    if (key === "category" && familyOf(categories, value)?.children?.length) next.delete("storage");
    startTransition(() => {
      setQuery(next.toString());
      router.push(`${pathname}?${next.toString()}`);
    });
  }

  const activeCategory = params.get("category") ?? "";
  const activeType = params.get("type") ?? "";
  const activeSort = params.get("sort") ?? "newest";
  const activeStorage = params.get("storage") ?? "";
  const family = familyOf(categories, activeCategory);
  const subcategories = family?.children ?? [];

  return (
    // data-pending lets the page dim the old results until the new ones arrive.
    <div className="relative space-y-4" data-pending={pending || undefined}>
      <p role="status" className="pointer-events-none absolute -bottom-5 left-0 mb-0! text-xs font-medium text-brand-700">
        {pending ? "Loading products…" : ""}
      </p>
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 py-1 no-scrollbar">
        <button
          onClick={() => update("category", "")}
          className={cn(
            "shrink-0 rounded-full px-3 py-1.5 text-sm font-medium",
            !activeCategory ? "bg-brand-700 text-white" : "bg-white text-ink-soft ring-1 ring-black/10",
          )}
        >
          All
        </button>
        {categories.map((category) => (
          <button
            key={category.id}
            onClick={() => update("category", category.slug)}
            className={cn(
              "shrink-0 rounded-full px-3 py-1.5 text-sm font-medium",
              family?.slug === category.slug
                ? "bg-brand-700 text-white"
                : "bg-white text-ink-soft ring-1 ring-black/10",
            )}
          >
            {category.name}
          </button>
        ))}
      </div>

      {family && subcategories.length > 0 && (
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 py-1 no-scrollbar" role="group" aria-label={`${family.name} subcategories`}>
          {[{ slug: family.slug, name: `All ${family.name.toLowerCase()}` }, ...subcategories].map((option) => (
            <button
              key={option.slug}
              type="button"
              aria-pressed={activeCategory === option.slug}
              onClick={() => update("category", option.slug)}
              className={cn(
                "shrink-0 rounded-full px-3 py-1 text-xs font-semibold",
                activeCategory === option.slug ? "bg-brand-100 text-brand-800 ring-1 ring-brand-700" : "bg-white text-ink-soft ring-1 ring-black/10",
              )}
            >
              {option.name}
            </button>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex rounded-full bg-white p-0.5 ring-1 ring-black/10">
          {TYPES.map((type) => (
            <button
              key={type.value}
              onClick={() => update("type", type.value)}
              className={cn(
                "rounded-full px-3 py-1 text-xs font-semibold",
                activeType === type.value ? "bg-brand-700 text-white" : "text-ink-soft",
              )}
            >
              {type.label}
            </button>
          ))}
        </div>

        {subcategories.length === 0 && (
          <div className="flex rounded-full bg-white p-0.5 ring-1 ring-black/10" role="group" aria-label="Fresh or frozen">
            {STORAGE.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={activeStorage === option.value}
                onClick={() => update("storage", option.value)}
                className={cn(
                  "rounded-full px-3 py-1 text-xs font-semibold",
                  activeStorage === option.value
                    ? option.value === "frozen"
                      ? "bg-sky-600 text-white"
                      : "bg-brand-700 text-white"
                    : "text-ink-soft",
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
        )}

        <select
          value={activeSort}
          onChange={(e) => update("sort", e.target.value)}
          className="ml-auto rounded-full border border-black/10 bg-white px-3 py-1.5 text-xs font-medium outline-none"
          aria-label="Sort products"
        >
          {SORTS.map((sort) => (
            <option key={sort.value} value={sort.value}>
              {sort.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
