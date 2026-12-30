import type { Category } from "./types";

/** Every category in one list, each parent followed by its subcategories. */
export function flattenCategories(categories: Category[]): Category[] {
  return categories.flatMap((category) => [category, ...(category.children ?? [])]);
}

/** The top-level category a slug belongs to, whether it names the parent or a subcategory. */
export function familyOf(categories: Category[], slug: string): Category | undefined {
  return categories.find((c) => c.slug === slug || c.children?.some((child) => child.slug === slug));
}

/** Orders a flat list, as the admin API returns it, with subcategories under their parent. */
export function nestOrder(categories: Category[]): Category[] {
  const parents = categories.filter((c) => !c.parent_id);
  return parents.flatMap((parent) => [parent, ...categories.filter((c) => c.parent_id === parent.id)]);
}

/** "Protein › Frozen protein" for a subcategory, otherwise just the name. */
export function categoryLabel(category: Category, all: Category[]): string {
  const parent = all.find((c) => c.id === category.parent_id);
  return parent ? `${parent.name} › ${category.name}` : category.name;
}
