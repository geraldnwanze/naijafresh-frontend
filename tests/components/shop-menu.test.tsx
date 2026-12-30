import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ShopMenu } from "@/components/shop-menu";

vi.mock("next/navigation", () => ({ usePathname: () => "/products" }));

const trigger = () => screen.getByRole("button", { name: "Shop" });

describe("ShopMenu", () => {
  it("opens to the product links", async () => {
    const user = userEvent.setup();
    render(<ShopMenu />);

    expect(trigger()).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("link")).not.toBeInTheDocument();

    await user.click(trigger());

    expect(trigger()).toHaveAttribute("aria-expanded", "true");
    expect(screen.getAllByRole("link").map((a) => a.getAttribute("href"))).toEqual([
      "/products",
      "/products?type=meal_kit",
      "/products?type=food_pack",
      "/categories/fresh-protein",
      "/categories/frozen-protein",
      "/categories/spices-seasonings",
    ]);
  });

  it("closes after choosing a link, even one on the same path", async () => {
    const user = userEvent.setup();
    render(<ShopMenu />);

    await user.click(trigger());
    await user.click(screen.getByRole("link", { name: "Meal kits" }));

    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("closes on Escape and gives focus back to the button", async () => {
    const user = userEvent.setup();
    render(<ShopMenu />);

    await user.click(trigger());
    await user.tab();
    await user.keyboard("{Escape}");

    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(trigger()).toHaveFocus();
  });

  it("closes on a click elsewhere or when focus moves on", async () => {
    const user = userEvent.setup();
    render(
      <>
        <ShopMenu />
        <button type="button">Elsewhere</button>
      </>,
    );

    await user.click(trigger());
    await user.click(screen.getByRole("button", { name: "Elsewhere" }));
    expect(screen.queryByRole("link")).not.toBeInTheDocument();

    await user.click(trigger());
    for (let i = 0; i < 7; i++) await user.tab();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});
