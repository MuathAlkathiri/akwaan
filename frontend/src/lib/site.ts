/**
 * What the site calls itself, in one place.
 *
 * The address was written out in `layout.tsx`, `robots.ts` and `sitemap.ts`
 * separately; a fourth copy for structured data would be the one that drifts.
 */
import { SOCIAL_LINKS } from "@/lib/social";

export const SITE_URL = "https://playakwaan.com";

export const SITE_NAME = "أكوان";

export const SITE_TITLE = "لعبة أكوان | لعبة جماعية للجمعات على الشاشة والجوال";

/** The home-screen name, without the tagline. */
export const SITE_SHORT_NAME = "أكوان";

/** The browser and installed-window chrome: the header's charcoal, `--look-page`. */
export const SITE_THEME_COLOR = "#1e1e22";

/** Behind the icon while the installed app opens: the icon's own charcoal, `--look-ground`. */
export const SITE_BACKGROUND_COLOR = "#2b2b31";

export const SITE_DESCRIPTION =
  "أكوان لعبة جماعية للجمعات، فريق ضد فريق: شاشة وحدة قدام الكل وكل واحد يلعب بجواله. اختاروا 3 عوالم وابدؤوا من المتصفح على طول، بدون تحميل أي تطبيق.";

/**
 * Every page a stranger can find through a search engine, and what its result
 * says; `page-metadata.ts` turns it into the page's metadata. `/try` is not
 * here: its words come from the trial it offers.
 */
export const PUBLIC_PAGES = {
  "/": {
    title: SITE_TITLE,
    // Already carries the name, so the layout's «| أكوان» is not added.
    named: true,
    description: SITE_DESCRIPTION,
  },
  "/how-to-play": {
    title: "كيف تلعب",
    description:
      "دليل أكوان من الصفر: وش تحتاجون، كيف ينضم اللاعبون بمسح رمز واحد، كيف تتكوّن المباراة من 3 عوالم و12 تحدي، وكيف تُحسب النقاط.",
  },
  "/worlds": {
    // Only Worlds open to players.
    title: "عوالم أكوان: أنمي، أفلام، كورة، أغاني وأكثر",
    named: true,
    description:
      "وش يعني «عالم» في أكوان، ووش يتغيّر في اللعب لما تغيّرون العالم: التحدي الخاص، المجالات، والمحتوى اللي يجيكم في المباراة.",
  },
  "/faq": {
    title: "الأسئلة الشائعة",
    description:
      "أجوبة سريعة عن أكوان: كم لاعب تحتاج اللعبة، هل كل واحد يحتاج حساب، هل تشتغل على أي جوال، وش يصير لو انقطع أحد، وكم تطول المباراة.",
  },
  // The three pages for people who search without knowing the name. Their
  // titles carry it already.
  "/group-games": {
    title: "ألعاب جماعية للجمعات بالجوال | لعبة أكوان",
    named: true,
    description:
      "12 تحدي مختلف في لعبة وحدة: فريق ضد فريق، شاشة وحدة وكل واحد بجواله. بدون تطبيق، وأول مباراة مجانية.",
  },
  "/guess-the-song": {
    title: "خمّن الأغنية من أول نغمة | لعبة أكوان",
    named: true,
    description:
      "تراهنون كم ثانية تكفيكم، وتسمعون بداية الأغنية وتجاوبون. أغاني سعودية وخليجية ومصرية وأجنبية وسبيستون.",
  },
  "/anime-quiz": {
    title: "أسئلة أنمي مع الأجوبة: ناروتو وون بيس وأكثر | أكوان",
    named: true,
    description:
      "10 أسئلة أنمي مع أجوبتها من ناروتو وون بيس وهجوم العمالقة وقاتل الشياطين، وبعدها تحدّوا أصحابكم على الشاشة.",
  },
  "/shop": {
    title: "المتجر",
    // No figures here: the prices live in one place (the backend catalogue),
    // and a copy in the page description is how Google kept showing
    // 15 / 60 / 150 after they changed.
    description:
      "أسعار باقات مباريات أكوان: مباراة وحدة، أو 3، أو 6 مباريات. تدفع مرة وحدة، بلا اشتراك ولا تجديد تلقائي.",
  },
  "/terms": {
    title: "شروط الاستخدام",
    description:
      "شروط استخدام لعبة أكوان الرقمية، بما في ذلك الدفع والاستخدام المقبول.",
  },
  "/privacy": {
    title: "سياسة الخصوصية",
    description:
      "توضح سياسة خصوصية أكوان البيانات المستخدمة في اللعب والدفع وحقوق طلب حذفها.",
  },
  "/refund": {
    title: "سياسة الاسترجاع",
    description:
      "شروط استرجاع مدفوعات جلسات أكوان الرقمية وطريقة تقديم الطلب ومدته.",
  },
  "/picture-credits": {
    title: "مصادر الصور",
    description:
      "أصحاب الصور المستخدمة في لعبة أكوان، ورخصة كل صورة ورابط مصدرها.",
  },
} as const satisfies Record<
  string,
  { title: string; description: string; named?: true }
>;

export type PublicPath = keyof typeof PUBLIC_PAGES;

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
    image: `${SITE_URL}/opengraph-image.jpg`,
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
