import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { JsonLd } from "@/components/json-ld";
import { absoluteUrl, pageMetadata, productJsonLd, summarise } from "@/lib/site";

import { makeProduct } from "../factories";

describe("summarise", () => {
  it("returns short text untouched and collapses whitespace", () => {
    expect(summarise("Fresh   crayfish\n from Lagos")).toBe("Fresh crayfish from Lagos");
  });

  it("cuts long text at a word boundary with an ellipsis", () => {
    const result = summarise("word ".repeat(60), 40);
    expect(result.length).toBeLessThanOrEqual(40);
    expect(result.endsWith("…")).toBe(true);
    expect(result).not.toMatch(/wor…$/);
  });
});

describe("site url", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("uses NEXT_PUBLIC_SITE_URL without a trailing slash", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://shop.example.com/");
    vi.resetModules();
    const site = await import("@/lib/site");
    expect(site.SITE_URL).toBe("https://shop.example.com");
    expect(site.absoluteUrl("/products/egusi")).toBe("https://shop.example.com/products/egusi");
  });

  it("never falls back to localhost in a production build", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    vi.stubEnv("NODE_ENV", "production");
    vi.resetModules();
    const site = await import("@/lib/site");
    expect(site.SITE_URL).toMatch(/^https:\/\//);
    expect(site.SITE_URL).not.toContain("localhost");
  });

  it("builds absolute URLs from a path with or without a leading slash", () => {
    expect(absoluteUrl("hygiene")).toBe(absoluteUrl("/hygiene"));
  });
});

describe("pageMetadata", () => {
  it("sets matching canonical, Open Graph and Twitter fields", () => {
    const meta = pageMetadata({ title: "Egusi", description: "Ground egusi", path: "/products/egusi" });
    expect(meta.alternates?.canonical).toBe("/products/egusi");
    expect(meta.openGraph).toMatchObject({ title: "Egusi", description: "Ground egusi", url: "/products/egusi" });
    expect(meta.twitter).toMatchObject({ card: "summary_large_image", title: "Egusi" });
  });

  it("falls back to the default preview card unless the page has its own picture", () => {
    const plain = pageMetadata({ title: "A", description: "B", path: "/a" });
    expect(plain.openGraph).toMatchObject({ images: [{ url: "/opengraph-image.png", width: 1200, height: 630 }] });
    expect(plain.twitter).toMatchObject({ images: ["/opengraph-image.png"] });

    const withImage = pageMetadata({ title: "A", description: "B", path: "/a", image: "https://cdn.test/a.jpg" });
    expect(withImage.openGraph).toMatchObject({ images: [{ url: "https://cdn.test/a.jpg" }] });
    expect(withImage.twitter).toMatchObject({ images: ["https://cdn.test/a.jpg"] });
  });
});

describe("productJsonLd", () => {
  it("prices in naira and marks stock", () => {
    const data = productJsonLd(makeProduct({ price_kobo: 150_050, is_available: true, in_stock: true }));
    expect(data.offers).toMatchObject({
      priceCurrency: "NGN",
      price: "1500.50",
      availability: "https://schema.org/InStock",
    });
  });

  it("reports out of stock and unavailable products as out of stock", () => {
    expect(productJsonLd(makeProduct({ in_stock: false })).offers.availability).toBe("https://schema.org/OutOfStock");
    expect(productJsonLd(makeProduct({ is_available: false })).offers.availability).toBe(
      "https://schema.org/OutOfStock",
    );
  });
});

describe("JsonLd", () => {
  it("cannot be closed early by catalogue text", () => {
    const html = renderToStaticMarkup(<JsonLd data={{ name: "</script><script>alert(1)</script>" }} />);
    expect(html.match(/<\/script>/g)).toHaveLength(1);
    expect(html).toContain("\\u003c/script>");
  });
});
