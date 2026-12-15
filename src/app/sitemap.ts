import type { MetadataRoute } from "next";
import { getSitemapCatalog } from "@/lib/api/catalog";
import { SITE_URL } from "@/lib/site-config";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseEntries: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/shop`, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/about`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE_URL}/contact`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE_URL}/faq`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE_URL}/shipping-policy`, changeFrequency: "monthly", priority: 0.5 },
  ];

  try {
    const { categories, productSlugs } = await getSitemapCatalog();
    const categoryEntries: MetadataRoute.Sitemap = categories.map((cat) => ({
      url: `${SITE_URL}/shop/${cat.slug}`,
      changeFrequency: "daily",
      priority: 0.8,
    }));
    const productEntries: MetadataRoute.Sitemap = productSlugs.map((slug) => ({
      url: `${SITE_URL}/product/${slug}`,
      changeFrequency: "daily",
      priority: 0.7,
    }));
    return [...baseEntries, ...categoryEntries, ...productEntries];
  } catch {
    return baseEntries;
  }
}
