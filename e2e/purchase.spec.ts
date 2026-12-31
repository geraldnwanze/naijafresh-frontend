import { expect, test } from "@playwright/test";

import { addFromProductPage, DEMO, fillDeliveryDetails, label, signIn, signUp, text, uniqueEmail } from "./helpers";

test.describe("buying as a new customer", () => {
  test("browse, build a cart, sign up at checkout and pay on delivery", async ({ page }, testInfo) => {
    // Browse: the shop lists real products, and search finds one.
    await page.goto("/products");
    await expect(page.getByRole("heading", { level: 1, name: "Shop" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Add to cart" }).first()).toBeVisible();

    await page.goto("/products?search=Waterleaf");
    await expect(page.getByRole("heading", { name: /Results for/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /Waterleaf/ }).first()).toBeVisible();

    // Two of an item, plus a weight-sold product (1 kg minimum).
    await addFromProductPage(page, "waterleaf", "Waterleaf", 1);
    await addFromProductPage(page, "parboiled-rice", "Parboiled Rice");
    await expect(page.getByRole("banner").getByRole("link", { name: /^Cart/ })).toContainText("3");

    // Cart: lines and the server-priced subtotal (2 × ₦600 + 1 kg × ₦1,900).
    await page.getByRole("banner").getByRole("link", { name: /^Cart/ }).click();
    await expect(page.getByRole("heading", { name: "Your cart" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Waterleaf" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Parboiled Rice" })).toBeVisible();
    await expect(page.getByRole("definition").filter({ hasText: /^₦3,100$/ }).first()).toBeVisible();

    // A guest is asked to sign in, and the cart survives the detour.
    await page.getByRole("link", { name: "Continue to checkout" }).click();
    await expect(page).toHaveURL(/\/login\?next=%2Fcheckout/);

    await signUp(page, { name: "Tola Buyer", email: uniqueEmail(testInfo.project.name), password: "secret-pass-1" }, "/checkout");
    await expect(page.getByRole("heading", { name: "Checkout" })).toBeVisible();

    // The name and email are pre-filled from the account.
    await expect(label(page, /^First name/)).toHaveValue("Tola");
    await expect(label(page, /^Last name/)).toHaveValue("Buyer");
    await expect(text(page, /2 × Waterleaf/)).toBeVisible();
    await expect(text(page, /1 kg × Parboiled Rice/)).toBeVisible();

    await fillDeliveryDetails(page);
    await label(page, "Cash on delivery").check();
    await page.getByRole("button", { name: "Place order" }).click();

    // Order page: confirmation, items, payment method.
    await expect(page).toHaveURL(/\/orders\/\d+\?placed=1/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/\S+/);
    await expect(text(page, "Waterleaf")).toBeVisible();
    await expect(text(page, "Parboiled Rice")).toBeVisible();
    await expect(text(page, "Cash on delivery")).toBeVisible();
    await expect(text(page, "12 Admiralty Way", { exact: false })).toBeVisible();

    // The cart was emptied.
    await page.goto("/cart");
    await expect(text(page, "Your cart is empty")).toBeVisible();

    // The order shows up in the customer's order list.
    await page.goto("/orders");
    await expect(page.getByRole("link").filter({ hasText: /\S+/ }).filter({ hasText: /₦/ }).first()).toBeVisible();
  });

  test("the customer gets a bell notification for the order", async ({ page }) => {
    await signIn(page, DEMO.customer);
    await addFromProductPage(page, "waterleaf", "Waterleaf");
    await page.goto("/checkout");
    await fillDeliveryDetails(page);
    await label(page, "Cash on delivery").check();
    await page.getByRole("button", { name: "Place order" }).click();
    await expect(page).toHaveURL(/\/orders\/\d+\?placed=1/);

    await page.getByRole("button", { name: /^Notifications/ }).first().click();
    await expect(page.getByRole("menu")).toContainText(/order/i);
  });
});

test.describe("cutting a protein", () => {
  test("the customer picks cut and a piece count, and it follows the order through", async ({ page }) => {
    await signIn(page, DEMO.customer);
    await page.goto("/products/fresh-beef-cut-washed");
    await expect(page.getByRole("heading", { level: 1, name: "Fresh Beef (Cut & Washed)" })).toBeVisible();

    await expect(page.getByLabel("Number of pieces")).toHaveCount(0);
    // A tick made before the page hydrates is lost, so tick until the piece picker appears.
    await expect(async () => {
      await page.getByLabel("Cut it for me").check();
      await expect(page.getByLabel("Number of pieces")).toBeVisible({ timeout: 1000 });
    }).toPass();
    await page.getByLabel("Number of pieces").selectOption("12");
    await page.getByRole("button", { name: /^Add to cart/ }).click();

    await page.goto("/cart");
    await expect(text(page, /Cut into 12 pieces/)).toBeVisible();

    await page.goto("/checkout");
    await expect(text(page, /cut into 12 pieces/)).toBeVisible();
    await fillDeliveryDetails(page);
    await label(page, "Cash on delivery").check();
    await page.getByRole("button", { name: "Place order" }).click();

    await expect(page).toHaveURL(/\/orders\/\d+\?placed=1/);
    await expect(text(page, /cut into 12 pieces/)).toBeVisible();
  });
});

test.describe("fresh and frozen protein", () => {
  test("Protein holds both, can be filtered, and a frozen cut can be ordered", async ({ page }) => {
    await signIn(page, DEMO.customer);
    await page.goto("/products?category=protein");
    await expect(text(page, "Fresh Beef (Cut & Washed)")).toBeVisible();
    await expect(text(page, "Frozen Chicken Wings")).toBeVisible();

    await page.getByRole("button", { name: "Frozen protein" }).click();
    await expect(page).toHaveURL(/category=frozen-protein/);
    await expect(text(page, "Frozen Chicken Wings")).toBeVisible();
    await expect(text(page, "Fresh Beef (Cut & Washed)")).toHaveCount(0);

    await page.goto("/products/frozen-chicken-wings");
    await expect(async () => {
      await page.getByLabel("Cut it for me").check();
      await expect(page.getByLabel("Number of pieces")).toBeVisible({ timeout: 1000 });
    }).toPass();
    await page.getByLabel("Number of pieces").selectOption("8");
    await page.getByRole("button", { name: /^Add to cart/ }).click();

    await page.goto("/cart");
    await expect(text(page, /Cut into 8 pieces/)).toBeVisible();
  });
});

test.describe("paying by card (test-mode gateway)", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, DEMO.customer);
    await addFromProductPage(page, "parboiled-rice", "Parboiled Rice");
    await page.goto("/checkout");
    await expect(page.getByRole("heading", { name: "Checkout" })).toBeVisible();
    await fillDeliveryDetails(page);
    await label(page, "Pay with card (Paystack)").check();
    await expect(text(page, /test mode/i).first()).toBeVisible();
    await page.getByRole("button", { name: "Place order" }).click();
    await expect(page).toHaveURL(/\/checkout\/mock-pay\?reference=/);
  });

  test("an approved payment marks the order paid", async ({ page }) => {
    await expect(text(page, "Amount due")).toBeVisible();
    await page.getByRole("button", { name: "Approve payment" }).click();

    await expect(text(page, /Payment successful/)).toBeVisible();
    await expect(page).toHaveURL(/\/orders\/\d+\?paid=1/);
    await expect(text(page, "Paid", { exact: true })).toBeVisible();
  });

  test("a declined card leaves the order unpaid and can be retried", async ({ page }) => {
    await page.getByRole("button", { name: "Simulate a declined card" }).click();
    await expect(text(page, /Payment declined/)).toBeVisible();

    // Trying again from the same screen works.
    await page.getByRole("button", { name: "Approve payment" }).click();
    await expect(page).toHaveURL(/\/orders\/\d+\?paid=1/);
  });
});

test.describe("the cart", () => {
  test("quantities, weights and removal update the totals", async ({ page }) => {
    await addFromProductPage(page, "waterleaf", "Waterleaf");
    await addFromProductPage(page, "parboiled-rice", "Parboiled Rice");
    await page.goto("/cart");

    await expect(page.getByRole("definition").filter({ hasText: /^₦2,500$/ }).first()).toBeVisible();

    await page.getByRole("button", { name: "Increase quantity" }).click();
    await expect(page.getByRole("definition").filter({ hasText: /^₦3,100$/ }).first()).toBeVisible();

    await page.getByRole("button", { name: /^Increase by/ }).click(); // rice: 1 kg -> 1.5 kg
    await expect(text(page, "1.5 kg")).toBeVisible();
    await expect(page.getByRole("definition").filter({ hasText: /^₦4,050$/ }).first()).toBeVisible();

    await page.getByRole("button", { name: "Remove" }).first().click();
    await page.getByRole("button", { name: "Remove" }).first().click();
    await expect(text(page, "Your cart is empty")).toBeVisible();
  });

  test("keeps the cart after a reload", async ({ page }) => {
    await addFromProductPage(page, "waterleaf", "Waterleaf", 2);
    await page.goto("/cart");
    await page.reload();

    await expect(page.getByRole("link", { name: "Waterleaf" })).toBeVisible();
    await expect(page.getByRole("banner").getByRole("link", { name: /^Cart/ })).toContainText("3");
  });

  test("checkout without an account sends you to sign in", async ({ page }) => {
    await addFromProductPage(page, "waterleaf", "Waterleaf");
    await page.goto("/checkout");

    await expect(page).toHaveURL(/\/login\?next=%2Fcheckout/);
  });
});

test.describe("when the card payment cannot be started", () => {
  test("the order is kept, the customer is told why, and can pay from the order page", async ({ page }) => {
    const message = "We couldn't start your card payment just now. Your order is saved, so you can try again from your order page in a moment.";

    // Make the API report what it now sends when Paystack refuses: the order is
    // saved, but the checkout carries an error and no redirect.
    await page.route("**/_api/v1/orders", async (route) => {
      if (route.request().method() !== "POST") return route.continue();

      const response = await route.fetch();
      const json = await response.json();
      json.checkout = { ...json.checkout, requires_redirect: false, authorization_url: null, is_mock: false, error: message };
      await route.fulfill({ response, json });
    });

    await signIn(page, DEMO.customer);
    await addFromProductPage(page, "waterleaf", "Waterleaf");
    await page.goto("/checkout");
    await fillDeliveryDetails(page);
    await label(page, "Pay with card (Paystack)").check();
    await page.getByRole("button", { name: "Place order" }).click();

    await expect(page.getByRole("status").filter({ hasText: "your order is saved" })).toBeVisible();
    await expect(page).toHaveURL(/\/orders\/\d+\?placed=1/);

    // The cart was emptied because the order exists.
    await expect(page.getByRole("banner").getByRole("link", { name: /^Cart/ })).not.toContainText(/\d/);

    // Trying again from the order page works.
    await page.unroute("**/_api/v1/orders");
    await page.getByRole("button", { name: "Complete payment" }).click();
    await expect(page).toHaveURL(/\/checkout\/mock-pay\?reference=/);
    await page.getByRole("button", { name: "Approve payment" }).click();
    await expect(page).toHaveURL(/\/orders\/\d+\?paid=1/);
    await expect(text(page, "Paid", { exact: true })).toBeVisible();
  });
});

test.describe("search and link previews", () => {
  test("a product page has a canonical URL, preview card and product markup", async ({ page, request }) => {
    await page.goto("/products/waterleaf");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/products\/waterleaf$/);
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", /Waterleaf/);
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute("content", "summary_large_image");

    // The default preview image is an absolute link to a real picture.
    const image = await page.locator('meta[property="og:image"]').getAttribute("content");
    expect(image).toMatch(/opengraph-image/);
    expect(image).toMatch(/^https?:\/\//);
    const imageResponse = await request.get(new URL(image!).pathname);
    expect(imageResponse.ok()).toBe(true);
    expect(imageResponse.headers()["content-type"]).toContain("image/png");

    const json = await page.locator('script[type="application/ld+json"]').first().textContent();
    expect(JSON.parse(json!)).toMatchObject({ "@type": "Product", name: "Waterleaf", offers: { priceCurrency: "NGN" } });
  });

  test("the sitemap lists the shop and its products, and robots.txt hides private areas", async ({ request }) => {
    const sitemap = await (await request.get("/sitemap.xml")).text();
    expect(sitemap).toContain("/products/waterleaf");
    expect(sitemap).toContain("/categories/");

    const robots = await (await request.get("/robots.txt")).text();
    expect(robots).toContain("Sitemap:");
    expect(robots).toContain("Disallow: /admin");
    expect(robots).toContain("Disallow: /checkout");
  });

  test("personal pages are marked noindex while the shop is not", async ({ page }) => {
    await page.goto("/login");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);

    await page.goto("/products");
    await expect(page.locator('meta[name="robots"][content*="noindex"]')).toHaveCount(0);
  });
});

test("the shop loads the rest of the catalogue on request", async ({ page }) => {
  await page.goto("/products");
  const cards = page.getByRole("button", { name: /^(Add|Unavailable)/ }).filter({ visible: true });
  await expect(cards).toHaveCount(48);

  await page.getByRole("button", { name: "Load more" }).click();

  await expect.poll(() => cards.count()).toBeGreaterThan(48);
});
