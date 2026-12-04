import type { MetadataRoute } from "next";
import { sitemapUrls } from "@/lib/seo";

// Static export: written once at build time to out/sitemap.xml.
export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return sitemapUrls();
}
