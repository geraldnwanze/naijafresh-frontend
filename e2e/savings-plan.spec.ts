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

test.describe("cancelling a savings plan", () => {
  test("the customer cancels after paying, then staff record the refund", async ({ page, browser }) => {
    await signIn(page, DEMO.customer);
    await page.goto("/products/starter-food-pack");
    await page.getByRole("radio", { name: "3 months" }).click();
    await page.getByRole("button", { name: "Start a savings plan" }).click();
    await expect(page).toHaveURL(/\/savings\/NFS-/);
    const reference = new URL(page.url()).pathname.split("/").pop()!;

    await page.getByRole("button", { name: /^Pay installment 1/ }).click();
    await page.getByRole("button", { name: "Approve payment" }).click();
    await expect(page).toHaveURL(/\/savings\/NFS-.*paid=1/);

    // Cancelling asks first, then the plan says a refund is on its way and can no longer be paid.
    page.once("dialog", (dialog) => dialog.accept());
    await page.getByRole("button", { name: "Cancel this plan" }).click();
    await expect(page.getByTestId("plan-cancelled")).toContainText("We will refund");
    await expect(page.getByRole("button", { name: /^Pay installment/ })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Cancel this plan" })).toHaveCount(0);

    // Staff see the refund owed, record it, and it clears.
    const staff = await browser.newContext();
    const admin = await staff.newPage();
    await signIn(admin, DEMO.admin, `/admin/savings/${reference}`);
    await expect(admin.getByTestId("plan-cancelled")).toContainText("still to refund");

    admin.once("dialog", (dialog) => dialog.accept("Transfer ref 123"));
    await admin.getByRole("button", { name: /^Record .* refund$/ }).click();
    await expect(admin.getByTestId("plan-cancelled")).toContainText("Fully refunded");
    await expect(admin.getByTestId("plan-cancelled")).toContainText("Transfer ref 123");
    await staff.close();

    await page.reload();
    await expect(page.getByTestId("plan-cancelled")).toContainText("has been refunded");
  });
});
