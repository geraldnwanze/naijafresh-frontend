import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { LoadMoreProducts } from "@/components/load-more-products";
import type { Paginated, Product } from "@/lib/types";

const getProducts = vi.fn();
vi.mock("@/lib/catalogue", () => ({ getProducts: (query: unknown) => getProducts(query) }));
vi.mock("@/components/product-grid", () => ({
  ProductGrid: ({ products }: { products: Product[] }) => <ul>{products.map((p) => <li key={p.id}>{p.name}</li>)}</ul>,
}));

const page = (ids: number[], lastPage: number) =>
  ({ data: ids.map((id) => ({ id, name: `Item ${id}` })), meta: { last_page: lastPage, total: 3 } }) as unknown as Paginated<Product>;

describe("LoadMoreProducts", () => {
  beforeEach(() => {
    getProducts.mockReset();
  });

  it("adds the next page with the same filters, once each, then drops the button", async () => {
    getProducts.mockResolvedValue(page([2, 3], 2));
    render(<LoadMoreProducts first={page([1, 2], 2)} query={{ category: "fruits", per_page: 48 }} />);

    await userEvent.click(screen.getByRole("button", { name: "Load more" }));

    expect(getProducts).toHaveBeenCalledWith({ category: "fruits", per_page: 48, page: 2 });
    expect(screen.getAllByRole("listitem").map((li) => li.textContent)).toEqual(["Item 1", "Item 2", "Item 3"]);
    expect(screen.queryByRole("button", { name: "Load more" })).not.toBeInTheDocument();
  });

  it("says so when it fails and lets the shopper try again", async () => {
    getProducts.mockRejectedValue(new Error("offline"));
    render(<LoadMoreProducts first={page([1], 2)} query={{}} />);

    await userEvent.click(screen.getByRole("button", { name: "Load more" }));

    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Load more" })).toBeEnabled();
  });

  it("has no button when everything fits on one page", () => {
    render(<LoadMoreProducts first={page([1], 1)} query={{}} />);

    expect(screen.queryByRole("button", { name: "Load more" })).not.toBeInTheDocument();
  });
});
