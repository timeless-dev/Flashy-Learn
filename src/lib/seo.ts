import type { Metadata } from "next";
import { absolute, OFFER, SITE_DESCRIPTION, SITE_NAME, TAGLINE } from "./site";

/** Title, description, address and share preview of a page that should be found. */
export function pageMeta({ title, description, path }: { title: string; description: string; path: string }): Metadata {
  // A page with its own preview text doesn't inherit the picture from app/opengraph-image.tsx.
  const images = [{ url: "/opengraph-image", width: 1200, height: 630, alt: `${SITE_NAME}: ${TAGLINE.toLowerCase()}. ${OFFER}.` }];
  return {
    title: { absolute: `${title} | ${SITE_NAME}` },
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, siteName: SITE_NAME, type: "website", locale: "en_US", images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

/** For sessions and personal pages: useful to a learner, useless as a search result. */
export const NO_INDEX: Metadata["robots"] = { index: false, follow: true };

export const ORGANIZATION = {
  "@type": "Organization",
  "@id": `${absolute("/")}#organization`,
  name: SITE_NAME,
  url: absolute("/"),
  slogan: TAGLINE,
  logo: { "@type": "ImageObject", url: absolute("/icon-512.png"), width: 512, height: 512 },
};

/** The site itself and what it is, for the homepage. */
export const siteGraph = (languages: string[]) => [
  ORGANIZATION,
  {
    "@type": "WebSite",
    "@id": `${absolute("/")}#website`,
    name: SITE_NAME,
    url: absolute("/"),
    description: SITE_DESCRIPTION,
    inLanguage: "en",
    publisher: { "@id": ORGANIZATION["@id"] },
  },
  {
    "@type": "WebApplication",
    name: SITE_NAME,
    url: absolute("/"),
    description: `${OFFER} for ${new Intl.ListFormat("en").format(languages)}.`,
    applicationCategory: "EducationalApplication",
    operatingSystem: "Any",
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: 0, priceCurrency: "USD" },
    publisher: { "@id": ORGANIZATION["@id"] },
  },
];

export function breadcrumbs(items: [name: string, path: string][]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: absolute(path) })),
  };
}
