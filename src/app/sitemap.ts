import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";

const BASE = (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/$/, "");

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const suites = await prisma.suite.findMany({
    where: { active: true },
    select: { slug: true, createdAt: true },
  });

  const now = new Date();
  return [
    { url: `${BASE}/`, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${BASE}/suites`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    ...suites.map((s) => ({
      url: `${BASE}/suites/${s.slug}`,
      lastModified: s.createdAt,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
