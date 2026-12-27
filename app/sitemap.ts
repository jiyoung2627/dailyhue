import type { MetadataRoute } from "next";
import { ACTIVITIES } from "@/lib/activities";

const BASE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://todays-cover.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${BASE}/`, changeFrequency: "daily", priority: 1 },
    { url: `${BASE}/calendar`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${BASE}/method`, changeFrequency: "monthly", priority: 0.5 },
    ...ACTIVITIES.map((a) => ({ url: `${BASE}/a/${a.id}`, changeFrequency: "weekly" as const, priority: 0.7 })),
  ];
}
