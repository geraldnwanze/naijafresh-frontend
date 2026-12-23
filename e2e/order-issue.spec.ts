import { expect, test } from "@playwright/test";

import {
  addFromProductPage,
  API_ORIGIN,
  apiToken,
  DEMO,
  fillDeliveryDetails,
  label,
  placeOrderViaApi,
  signIn,
  signUp,
  text,
  uniqueEmail,
} from "./helpers";

/** A 1x1 PNG, standing in for the customer's photo. */
const PHOTO = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);

test("a customer reports a bad item and staff refund it", async ({ page, request, browser }) => {
  const order = await placeOrderViaApi(request, DEMO.customer, "waterleaf", 2);

  const token = await apiToken(request, DEMO.admin);
  for (const status of ["confirmed", "processing", "preparing", "ready_for_pickup", "out_for_delivery", "delivered"]) {
    const res = await request.put(`${API_ORIGIN}/api/v1/admin/orders/${order.id}/status`, {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
      data: { status },
    });
    expect(res.ok(), await res.text()).toBeTruthy();
  }

  await signIn(page, DEMO.customer, `/orders/${order.id}`);
  await page.getByRole("button", { name: "Report a problem" }).click();
  await page.getByRole("checkbox", { name: "Waterleaf" }).check();
  await label(page, /^Tell us what happened/).fill("The leaves arrived wilted and brown.");
  await page.locator('input[type="file"]').setInputFiles({ name: "leaves.png", mimeType: "image/png", buffer: PHOTO });
  await expect(text(page, "1 photo(s) ready")).toBeVisible();
  await page.getByRole("button", { name: "Send report" }).click();
  await expect(page.getByTestId("order-issues").filter({ visible: true })).toContainText("Being looked at");

  const staff = await (await browser.newContext()).newPage();
  await signIn(staff, DEMO.admin, "/admin/issues");
  await staff.getByRole("link", { name: order.reference }).click();
  await expect(staff.getByRole("img", { name: "Photo 1 from the customer" })).toBeVisible();
  staff.on("dialog", (dialog) => dialog.accept());
  await staff.getByRole("button", { name: "Record refund" }).click();
  await expect(staff.getByTestId("issue-outcome")).toContainText("Refunded");

  await page.reload();
  await expect(page.getByTestId("order-issues").filter({ visible: true })).toContainText("refunded");
  await staff.context().close();
});

test("goodwill credit from staff is spent at checkout", async ({ page, request }) => {
  const token = await apiToken(request, DEMO.admin);
  const headers = { Authorization: `Bearer ${token}`, Accept: "application/json" };
  const email = uniqueEmail("credit");

  await signUp(page, { name: "Credit Customer", email, password: "password123" });
  const res = await request.post(`${API_ORIGIN}/api/v1/admin/store-credit`, {
    headers,
    data: { email, amount_kobo: 10_000_000, note: "Welcome." },
  });
  expect(res.ok(), await res.text()).toBeTruthy();

  await page.goto("/account");
  await expect(page.getByTestId("store-credit").filter({ visible: true })).toContainText("₦100,000");

  await addFromProductPage(page, "waterleaf", "Waterleaf");
  await page.goto("/checkout");
  await fillDeliveryDetails(page);
  await expect(page.getByTestId("amount-due")).toContainText("₦0 left to pay");
  await page.getByRole("button", { name: "Place order" }).click();

  // Credit covers it all, so there is no card page and the order is already confirmed.
  await expect(page).toHaveURL(/\/orders\/\d+/);
  await expect(text(page, "Confirmed").first()).toBeVisible();
});
