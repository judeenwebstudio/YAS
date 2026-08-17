import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { absoluteUrl } from "@/lib/site-url";

export const dynamic = "force-dynamic";

const publicRoutes = [
  "/", "/shop", "/men", "/women", "/couples", "/kids", "/customize", "/new-arrivals", "/best-sellers",
  "/about", "/contact", "/faq", "/size-guide", "/track-order",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, policies] = await Promise.all([db.product.findMany({
    where: { status: "ACTIVE", demoContent: false },
    select: { slug: true, updatedAt: true, images: { where: { isPrimary: true }, select: { url: true }, take: 1 } },
  }), db.policyPage?.findMany({ where: { published: true }, select: { slug: true, updatedAt: true } }) ?? Promise.resolve([])]);
  const now = new Date();
  return [
    ...publicRoutes.map((route) => ({ url: absoluteUrl(route), lastModified: now, changeFrequency: route === "/" ? "weekly" as const : "monthly" as const, priority: route === "/" ? 1 : 0.7 })),
    ...policies.map((policy) => ({ url: absoluteUrl(`/${policy.slug}`), lastModified: policy.updatedAt || now, changeFrequency: "monthly" as const, priority: 0.6 })),
    ...products.map((product) => ({
      url: absoluteUrl(`/product/${product.slug}`),
      lastModified: product.updatedAt || now,
      changeFrequency: "weekly" as const,
      priority: 0.8,
      images: product.images[0]?.url ? [product.images[0].url] : undefined,
    })),
  ];
}
