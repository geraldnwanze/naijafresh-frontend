import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ReportProblem } from "@/components/report-problem";
import type { OrderItem } from "@/lib/types";
import { renderWithStore } from "../render";

const apiFetch = vi.hoisted(() => vi.fn().mockResolvedValue({}));

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/components/providers/auth-provider", () => ({ useAuth: () => ({ token: "t", user: null }) }));
vi.mock("@/lib/api", async (original) => ({ ...(await original<typeof import("@/lib/api")>()), apiFetch }));

const items = [{ id: 7, name: "Waterleaf" }] as OrderItem[];

describe("ReportProblem", () => {
  it("asks for the items before sending, then sends what was chosen", async () => {
    const user = userEvent.setup();
    renderWithStore(<ReportProblem orderId={3} items={items} />);

    await user.click(screen.getByRole("button", { name: "Report a problem" }));
    await user.selectOptions(screen.getByRole("combobox"), "missing");
    await user.type(screen.getByRole("textbox"), "It was not in the bag.");
    await user.click(screen.getByRole("button", { name: "Send report" }));

    expect(screen.getByText("Choose the items with a problem.")).toBeInTheDocument();
    expect(apiFetch).not.toHaveBeenCalledWith("/orders/3/issues", expect.anything());

    await user.click(screen.getByRole("checkbox", { name: "Waterleaf" }));
    await user.click(screen.getByRole("button", { name: "Send report" }));

    expect(apiFetch).toHaveBeenCalledWith("/orders/3/issues", {
      method: "POST",
      token: "t",
      body: { reason: "missing", description: "It was not in the bag.", item_ids: [7], photos: [], refund_preference: "money" },
    });
  });
});
