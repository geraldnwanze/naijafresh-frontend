import type { Metadata } from "next";

import type { Product } from "./types";

export const SITE_NAME = "NaijaFresh";

export const SITE_TAGLINE = "Fresh Nigerian Ingredients & Ready-to-Cook Meals";

export const SITE_DESCRIPTION =
  "Shop fresh Nigerian foodstuff, local spices and ready-to-cook meal kits, washed and hygienically packed, delivered to your door.";

/** Where the storefront lives when NEXT_PUBLIC_SITE_URL is not set at build time. */
const DEPLOYED_FALLBACK = "https://naijafresh-frontend.nwanzegerald.workers.dev";

/**
 * Public origin of the storefront, used for canonical links, Open Graph URLs,
 * the sitemap and structured data. Link previews need an absolute URL that
 * crawlers can reach, so a production build never falls back to localhost.
 */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.NODE_ENV === "production" ? DEPLOYED_FALLBACK : "http://localhost:3000")
).replace(/\/+$/, "");

export function absoluteUrl(path = "/"): string {
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

/** The preview card shown when a page has no picture of its own (app/opengraph-image.png). */
const DEFAULT_PREVIEW = { url: "/opengraph-image.png", width: 1200, height: 630, alt: `${SITE_NAME}: ${SITE_TAGLINE}` };

/** Page metadata for areas that must stay out of search results (account, cart, checkout). */
export const NO_INDEX: Metadata = { robots: { index: false, follow: false } };

/** Trim a description to the length search engines and chat apps show. */
export function summarise(text: string, max = 155): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1).replace(/\s+\S*$/, "")}…`;
}

/**
 * Page metadata with matching Open Graph and Twitter cards and a canonical URL.
 * Pages that set `openGraph` hide the root `opengraph-image` file, so the default
 * card is added here explicitly unless the page has its own picture.
 */
export function pageMetadata(input: {
  title: string;
  description: string;
  path: string;
  image?: string | null;
}): Metadata {
  const images = [input.image ? { url: input.image, alt: input.title } : DEFAULT_PREVIEW];

  return {
    title: input.title,
    description: input.description,
    alternates: { canonical: input.path },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      title: input.title,
      description: input.description,
      url: input.path,
      images,
    },
    twitter: {
      card: "summary_large_image",
      title: input.title,
      description: input.description,
      images: images.map((i) => i.url),
    },
  };
}

/** schema.org Product markup so search results can show price and stock. */
export function productJsonLd(product: Product) {
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: summarise(product.description, 300),
    url: absoluteUrl(`/products/${product.slug}`),
    ...(product.image_url ? { image: [product.image_url] } : {}),
    ...(product.category ? { category: product.category.name } : {}),
    brand: { "@type": "Brand", name: SITE_NAME },
    offers: {
      "@type": "Offer",
      url: absoluteUrl(`/products/${product.slug}`),
      priceCurrency: "NGN",
      price: (product.price_kobo / 100).toFixed(2),
      availability:
        product.is_available && product.in_stock
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
    },
  };
}

/** Organisation and site-search markup for the home page. */
export function siteJsonLd() {
  return [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: SITE_NAME,
      url: SITE_URL,
      logo: absoluteUrl("/icon.png"),
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: SITE_NAME,
      url: SITE_URL,
      potentialAction: {
        "@type": "SearchAction",
        target: `${SITE_URL}/products?search={search_term_string}`,
        "query-input": "required name=search_term_string",
      },
    },
  ];
}
