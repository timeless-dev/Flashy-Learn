import type { MetadataRoute } from "next";
import { absolute } from "@/lib/site";

// Every crawler is welcome, AI assistants included. Sessions carry a "noindex" tag instead of being blocked here:
// a crawler that can't open a page can't see the tag either.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/admin", "/auth/"] }, sitemap: absolute("/sitemap.xml") };
}
