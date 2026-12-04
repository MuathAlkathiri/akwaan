/**
 * What the site calls itself, in one place.
 *
 * The address was written out in `layout.tsx`, `robots.ts` and `sitemap.ts`
 * separately; a fourth copy for structured data would be the one that drifts.
 */
export const SITE_URL = "https://playakwaan.com";

export const SITE_NAME = "أكوان";

export const SITE_TITLE = "أكوان — لعبة جماعية لعوالم وتحديات";

export const SITE_DESCRIPTION =
  "أكوان لعبة جماعية للمة والسفرات: شغّلوها على شاشة واحدة وكل واحد يشارك من جواله، واختاروا بين عوالم مختلفة وتحديات متنوعة تضحّك الكل وتخلي المنافسة حماس.";

/**
 * Every spelling a player might type, declared as one entity.
 *
 * Searching «لعبة اكوان» returns «هل المقصود: لعبة أكوام» — Google reads the
 * hamza-less spelling as a misspelling of another word, because it has not
 * recorded أكوان as an entity of its own. These are what tie the spellings
 * together; the bare name alone cannot.
 */
const ALTERNATE_NAMES = ["اكوان", "لعبة أكوان", "Akwaan", "akwaan"] as const;

/**
 * The home page's JSON-LD.
 *
 * `VideoGame`, deliberately, not `Organization`. A shop called أكوان sells
 * Arabic children's toys at akwan.me — same Arabic name, different business.
 * The generic type would place us beside it; the specific one says which
 * أكوان this is.
 *
 * No `offers`: prices live in `TOKEN_PACKS` in the backend, and a copy here
 * would be a second source that quietly falls behind the first.
 */
export function siteStructuredData(): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "VideoGame",
    name: SITE_NAME,
    alternateName: [...ALTERNATE_NAMES],
    url: SITE_URL,
    image: `${SITE_URL}/opengraph-image.png`,
    description: SITE_DESCRIPTION,
    inLanguage: "ar",
    gamePlatform: "Web browser",
    playMode: "MultiPlayer",
    applicationCategory: "GameApplication",
    operatingSystem: "Any",
    numberOfPlayers: { "@type": "QuantitativeValue", minValue: 2 },
  };
}

/**
 * The site itself, beside the game.
 *
 * Carries the same alternate names so the entity is claimed whether a crawler
 * reads the game or the site first.
 */
export function websiteStructuredData(): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    alternateName: [...ALTERNATE_NAMES],
    url: SITE_URL,
    inLanguage: "ar",
  };
}
