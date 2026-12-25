import type { MetadataRoute } from "next";

import { SITE_URL } from "@/lib/site";

/**
 * What a crawler should index, and how much each page is worth.
 *
 * Only pages a stranger can read without a Match: the home page, the three
 * explainers, the three search pages, and the three legal pages a payment
 * provider checks. Everything behind a join code or a login is deliberately
 * absent — it would be crawled, found empty, and counted against the site.
 * World pages are absent too:
 * `/worlds/[worldId]` only redirects into setup and has no text of its own.
 *
 * No `lastModified`: the time of the build on every page is a date Google
 * learns to ignore, and nothing here knows when a page's words last changed.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { path: "", changeFrequency: "weekly" as const, priority: 1 },
    {
      path: "/how-to-play",
      changeFrequency: "monthly" as const,
      priority: 0.8,
    },
    // The solo trial: the one page a stranger can play without an account.
    { path: "/try", changeFrequency: "weekly" as const, priority: 0.8 },
    { path: "/worlds", changeFrequency: "monthly" as const, priority: 0.8 },
    // Written for searches that do not name the game.
    {
      path: "/group-games",
      changeFrequency: "monthly" as const,
      priority: 0.8,
    },
    {
      path: "/guess-the-song",
      changeFrequency: "monthly" as const,
      priority: 0.8,
    },
    { path: "/anime-quiz", changeFrequency: "monthly" as const, priority: 0.8 },
    { path: "/faq", changeFrequency: "monthly" as const, priority: 0.6 },
    // The public price list: what a visitor and a payment provider look for.
    { path: "/shop", changeFrequency: "monthly" as const, priority: 0.6 },
    // Linked from every page's footer and checked by payment providers, so they
    // belong in the map — but nobody searches for them.
    { path: "/terms", changeFrequency: "yearly" as const, priority: 0.3 },
    { path: "/privacy", changeFrequency: "yearly" as const, priority: 0.3 },
    { path: "/refund", changeFrequency: "yearly" as const, priority: 0.3 },
  ].map(({ path, changeFrequency, priority }) => ({
    url: `${SITE_URL}${path}`,
    changeFrequency,
    priority,
  }));
}
