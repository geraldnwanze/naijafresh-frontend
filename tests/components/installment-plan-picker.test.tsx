import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { InstallmentPlanPicker } from "@/components/installment-plan-picker";
import { makeProduct } from "../factories";

const apiFetch = vi.fn();
const push = vi.fn();
let signedIn = true;

vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  apiFetch: (...args: unknown[]) => apiFetch(...args),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/components/providers/auth-provider", () => ({
  useAuth: () => ({ user: signedIn ? { id: 1 } : null, token: signedIn ? "tok" : null }),
}));
vi.mock("@/components/providers/toast-provider", () => ({ useToast: () => ({ toast: vi.fn() }) }));

const pack = makeProduct({
  id: 9,
  slug: "starter-food-pack",
  type: "food_pack",
  is_food_pack: true,
  installment_options: [
    { months: 3, first_kobo: 733_334, monthly_kobo: 733_333, monthly: "₦7,333", total_kobo: 2_200_000, total: "₦22,000" },
    { months: 6, first_kobo: 366_670, monthly_kobo: 366_666, monthly: "₦3,667", total_kobo: 2_200_000, total: "₦22,000" },
  ],
});

beforeEach(() => {
  signedIn = true;
  push.mockReset();
  apiFetch.mockReset().mockResolvedValue({ data: { reference: "NFS-ABC12345" } });
});

describe("InstallmentPlanPicker", () => {
  it("shows nothing for a product that cannot be paid in installments", () => {
    render(<InstallmentPlanPicker product={makeProduct()} />);

    expect(screen.queryByTestId("installment-picker")).not.toBeInTheDocument();
  });

  it("shows what each month costs and updates when another length is chosen", async () => {
    render(<InstallmentPlanPicker product={pack} />);

    expect(screen.getByText("₦7,333.33")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("radio", { name: "6 months" }));

    expect(screen.getByText("₦3,666.66")).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "6 months" })).toHaveAttribute("aria-checked", "true");
  });

  it("starts the chosen plan and opens it", async () => {
    render(<InstallmentPlanPicker product={pack} />);

    await userEvent.click(screen.getByRole("radio", { name: "6 months" }));
    await userEvent.click(screen.getByRole("button", { name: "Start a savings plan" }));

    expect(apiFetch).toHaveBeenCalledWith("/contribution-plans", {
      method: "POST",
      token: "tok",
      body: { product_id: 9, months: 6 },
    });
    expect(push).toHaveBeenCalledWith("/savings/NFS-ABC12345");
  });

  it("sends a signed-out visitor to sign in instead of starting a plan", async () => {
    signedIn = false;
    render(<InstallmentPlanPicker product={pack} />);

    await userEvent.click(screen.getByRole("button", { name: "Start a savings plan" }));

    expect(apiFetch).not.toHaveBeenCalled();
    expect(push).toHaveBeenCalledWith(`/login?next=${encodeURIComponent("/products/starter-food-pack")}`);
  });

  it("will not start a plan for a pack that is out of stock", () => {
    render(<InstallmentPlanPicker product={{ ...pack, in_stock: false }} />);

    expect(screen.getByRole("button", { name: "Start a savings plan" })).toBeDisabled();
  });
});
