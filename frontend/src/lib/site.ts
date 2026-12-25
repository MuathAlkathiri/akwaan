/**
 * What the site calls itself, in one place.
 *
 * The address was written out in `layout.tsx`, `robots.ts` and `sitemap.ts`
 * separately; a fourth copy for structured data would be the one that drifts.
 */
import { SOCIAL_LINKS } from "@/lib/social";

export const SITE_URL = "https://playakwaan.com";

export const SITE_NAME = "أكوان";

export const SITE_TITLE = "أكوان — لعبة جماعية لعوالم وتحديات";

/** The home-screen name, without the tagline. */
export const SITE_SHORT_NAME = "أكوان";

/** The browser and installed-window chrome: the header's charcoal, `--look-page`. */
export const SITE_THEME_COLOR = "#1e1e22";

/** Behind the icon while the installed app opens: the icon's own charcoal, `--look-ground`. */
export const SITE_BACKGROUND_COLOR = "#2b2b31";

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
 * The official channels, read from `social.ts` so a new one lands here too.
 * `sameAs` is how a crawler learns that those accounts and this site are
 * one أكوان.
 */
function officialProfiles(): string[] {
  return SOCIAL_LINKS.map((link) => link.href);
}

/**
 * Who publishes the game, as Google reads it for the name and logo shown in
 * results. A publisher is an `Organization` by schema.org's own definition;
 * the game itself stays `VideoGame` (see below). The logo is the full mark at
 * 180px: Google wants at least 112px, so the 96px favicon would be too small.
 */
function publisher(): Record<string, unknown> {
  return {
    "@type": "Organization",
    name: SITE_NAME,
    url: SITE_URL,
    logo: {
      "@type": "ImageObject",
      url: `${SITE_URL}/apple-icon.png`,
      width: 180,
      height: 180,
    },
    sameAs: officialProfiles(),
  };
}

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
    sameAs: officialProfiles(),
    publisher: publisher(),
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
    publisher: publisher(),
  };
}
