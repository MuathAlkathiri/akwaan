import { describe, expect, it } from "vitest";
import {
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_URL,
  siteStructuredData,
  websiteStructuredData,
} from "@/lib/site";
import { SOCIAL_LINKS } from "@/lib/social";

describe("the site's structured data", () => {
  it("declares a game, not a company", () => {
    // A generic Organization puts us in the same bucket as akwan.me, an Arabic
    // children's toy shop that shares the name. VideoGame is the one signal
    // that tells a search engine which «أكوان» this is.
    const data = siteStructuredData();
    expect(data["@type"]).toBe("VideoGame");
  });

  it("claims every spelling a player might search", () => {
    // Google answered «لعبة اكوان» with «هل المقصود: لعبة أكوام» — it reads the
    // hamza-less spelling as a typo. alternateName is what ties them together.
    const data = siteStructuredData();
    const names = data.alternateName as string[];
    for (const spelling of ["اكوان", "لعبة أكوان", "Akwaan", "akwaan"])
      expect(names).toContain(spelling);
  });

  it("says the same thing the page metadata says", () => {
    // Two descriptions that drift apart are worse than one that is merely
    // imperfect: the crawler and the reader get different claims.
    const data = siteStructuredData();
    expect(data.description).toBe(SITE_DESCRIPTION);
    expect(data.name).toBe(SITE_NAME);
  });

  it("addresses every asset absolutely, as a crawler needs", () => {
    const data = siteStructuredData();
    expect(data.url).toBe(SITE_URL);
    expect(String(data.image)).toMatch(/^https:\/\//);
  });

  it("links the official channels from the one list that holds them", () => {
    // sameAs ties the social accounts and the site into one entity. Read from
    // social.ts, so a channel added there cannot be missing here.
    const hrefs = SOCIAL_LINKS.map((link) => link.href);
    expect(hrefs).toEqual([
      "https://www.tiktok.com/@playakwaan",
      "https://www.instagram.com/playakwaan/",
      "https://www.snapchat.com/add/playakwaan",
    ]);
    expect(siteStructuredData().sameAs).toEqual(hrefs);
    for (const data of [siteStructuredData(), websiteStructuredData()]) {
      expect((data.publisher as Record<string, unknown>).sameAs).toEqual(hrefs);
    }
  });

  it("names أكوان as publisher, with a logo Google will accept", () => {
    for (const data of [siteStructuredData(), websiteStructuredData()]) {
      const publisher = data.publisher as Record<string, unknown>;
      expect(publisher["@type"]).toBe("Organization");
      expect(publisher.name).toBe(SITE_NAME);
      const logo = publisher.logo as Record<string, unknown>;
      expect(String(logo.url)).toMatch(new RegExp(`^${SITE_URL}/`));
      // Google's minimum for a logo is 112px.
      expect(Number(logo.width)).toBeGreaterThanOrEqual(112);
    }
    // The game keeps its own type; the publisher is beside it, not instead.
    expect(siteStructuredData()["@type"]).toBe("VideoGame");
    expect(websiteStructuredData()["@type"]).toBe("WebSite");
  });
});
