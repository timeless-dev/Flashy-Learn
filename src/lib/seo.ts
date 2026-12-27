import type { Metadata } from "next";
import { absolute } from "./site";

/** Title, description, address and share preview of a page that should be found. */
export function pageMeta({ title, description, path }: { title: string; description: string; path: string }): Metadata {
  // A page with its own preview text doesn't inherit the picture from app/opengraph-image.tsx.
  const images = [{ url: "/opengraph-image", width: 1200, height: 630 }];
  return {
    title: { absolute: `${title} | Flashy` },
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, siteName: "Flashy", type: "website", locale: "en_US", images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

/** For sessions and personal pages: useful to a learner, useless as a search result. */
export const NO_INDEX: Metadata["robots"] = { index: false, follow: true };

export const ORGANIZATION = { "@type": "Organization", name: "Flashy", url: absolute("/") };

export function breadcrumbs(items: [name: string, path: string][]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: absolute(path) })),
  };
}
