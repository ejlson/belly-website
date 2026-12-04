import type { MetadataRoute } from "next";
import { origin } from "@/lib/seo";

// Static export: written once at build time to out/robots.txt.
export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${origin}/sitemap.xml`,
  };
}
