import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ProductFilters } from "@/components/product-filters";

const push = vi.fn();
let search = "category=protein";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
  usePathname: () => "/products",
  useSearchParams: () => new URLSearchParams(search),
}));

beforeEach(() => {
  push.mockReset();
  search = "category=protein";
});

describe("ProductFilters fresh / frozen", () => {
  it("filters to fresh or frozen and keeps the category", async () => {
    render(<ProductFilters categories={[]} />);

    await userEvent.click(screen.getByRole("button", { name: "Fresh" }));
    expect(push).toHaveBeenLastCalledWith("/products?category=protein&storage=chilled");

    await userEvent.click(screen.getByRole("button", { name: "❄️ Frozen" }));
    expect(push).toHaveBeenLastCalledWith("/products?category=protein&storage=frozen");
  });

  it("shows the current choice and clears it with Any", async () => {
    search = "category=protein&storage=frozen";
    render(<ProductFilters categories={[]} />);

    expect(screen.getByRole("button", { name: "❄️ Frozen" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Fresh" })).toHaveAttribute("aria-pressed", "false");

    await userEvent.click(screen.getByRole("button", { name: "Any" }));
    expect(push).toHaveBeenLastCalledWith("/products?category=protein");
  });
});

describe("subcategories", () => {
  const protein = {
    id: 1, name: "Protein", slug: "protein", description: null, image_url: null, position: 0, is_active: true,
    children: [{ id: 2, name: "Frozen protein", slug: "frozen-protein", description: null, image_url: null, position: 0, is_active: true }],
  };

  it("offers them under their parent, in place of the fresh or frozen filter", async () => {
    search = "category=protein&storage=frozen";
    render(<ProductFilters categories={[protein]} />);

    expect(screen.queryByRole("group", { name: "Fresh or frozen" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Frozen protein" }));
    expect(push).toHaveBeenLastCalledWith("/products?category=frozen-protein");
  });

  it("keeps the parent highlighted while a subcategory is chosen", () => {
    search = "category=frozen-protein";
    render(<ProductFilters categories={[protein]} />);

    expect(screen.getByRole("button", { name: "Protein" })).toHaveClass("bg-brand-700");
    expect(screen.getByRole("button", { name: "Frozen protein" })).toHaveAttribute("aria-pressed", "true");
  });
});
