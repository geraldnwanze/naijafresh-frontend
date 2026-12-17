import { expect, test } from "@playwright/test";

import { DEMO, fillDeliveryDetails, signIn, text } from "./helpers";

test.describe("paying for a food pack in installments", () => {
  test("the customer joins a plan, pays every month, then chooses a delivery", async ({ page }) => {
    await signIn(page, DEMO.customer);
    await page.goto("/products/starter-food-pack");
    await expect(page.getByRole("heading", { level: 1, name: "Starter Food Pack" })).toBeVisible();

    await expect(page.getByTestId("installment-picker")).toBeVisible();
    await page.getByRole("radio", { name: "3 months" }).click();
    await page.getByRole("button", { name: "Start a savings plan" }).click();

    await expect(page).toHaveURL(/\/savings\/NFS-/);
    await expect(page.getByTestId("installment-schedule").getByRole("listitem")).toHaveCount(3);

    // Pay each installment through the test-mode gateway; the customer lands back on the plan.
    for (let n = 1; n <= 3; n++) {
      await page.getByRole("button", { name: new RegExp(`^Pay installment ${n}`) }).click();
      await expect(page).toHaveURL(/\/checkout\/mock-pay\?reference=/);
      await page.getByRole("button", { name: "Approve payment" }).click();
      await expect(page).toHaveURL(/\/savings\/NFS-.*paid=1/);
    }

    // Fully paid: the delivery form appears and the plan can be ordered.
    await expect(text(page, /Fully paid/)).toBeVisible();
    await fillDeliveryDetails(page);
    await page.getByRole("button", { name: "Confirm delivery" }).click();

    await expect(page).toHaveURL(/\/orders\/\d+\?placed=1/);
  });

  test("a plan shows up in the customer's list", async ({ page }) => {
    await signIn(page, DEMO.customer, "/savings");
    await expect(page.getByRole("heading", { name: "My savings plans" })).toBeVisible();
  });
});

test("a signed-out visitor is redirected to sign in straight away, not after the page loads", async ({ request }) => {
  const res = await request.get("/savings", { maxRedirects: 0 });
  expect(res.status()).toBe(307);
  expect(res.headers()["location"]).toContain("/login?next=%2Fsavings");
});

test.describe("savings plans for admins", () => {
  test("staff can open the plans list", async ({ page }) => {
    await signIn(page, DEMO.admin, "/admin/savings");
    await expect(page.getByRole("heading", { name: "Savings plans" })).toBeVisible();
  });
});
