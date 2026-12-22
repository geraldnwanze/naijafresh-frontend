import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { Footer } from "@/components/footer";

const auth = vi.hoisted(() => ({ user: null as unknown, loading: false }));

vi.mock("@/components/providers/auth-provider", () => ({ useAuth: () => auth }));

describe("Footer", () => {
  beforeEach(() => {
    auth.user = null;
    auth.loading = false;
  });

  it("links to savings plans and offers sign in to a visitor", () => {
    render(<Footer />);

    expect(screen.getByRole("link", { name: "Savings plans" })).toHaveAttribute("href", "/savings");
    expect(screen.getByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/login");
  });

  it("hides sign in once signed in", () => {
    auth.user = { id: 1, name: "Ada" };
    render(<Footer />);

    expect(screen.queryByRole("link", { name: "Sign in" })).not.toBeInTheDocument();
  });
});
