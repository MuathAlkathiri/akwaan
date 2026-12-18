import type { Metadata } from "next";
import localFont from "next/font/local";
import { Providers } from "./providers";
import { Layout } from "@/components/layout";
import { hostScaleBootScript } from "@/components/layout/host-scale";
import "./globals.css";
import {
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_TITLE,
  SITE_URL,
} from "@/lib/site";

// The identity sets headings in 800 and 900. The file is a variable font, so
// the range is what decides whether a `font-weight: 800` lands on a real 800
// or is quietly clamped to 700 — which looks like nothing is wrong, only
// lighter than the design everywhere at once.
const displayFont = localFont({
  src: "./fonts/NotoKufiArabic/NotoKufiArabic-Variable.ttf",
  weight: "600 900",
  variable: "--font-display",
  display: "swap",
});

const bodyFont = localFont({
  src: "./fonts/ReadexPro/ReadexPro-Variable.ttf",
  weight: "400 700",
  variable: "--font-body",
  display: "swap",
});

// Lalezar at its own size: the challenge setup screen's challenge name
// and its «كيف تنلعب» cards only, through `font-lalezar`. Bundled, so the
// build fetches nothing.
const lobbyDisplayFont = localFont({
  src: "./fonts/Lalezar/Lalezar-Regular.ttf",
  weight: "400",
  variable: "--font-lalezar",
  display: "swap",
});

// Google Sans, the play face: the question, the phone and the result screens
// (`font-play`). Two files per weight, Latin and Arabic, loaded as two faces;
// `--font-play` in `globals.css` lists Latin first so digits and English names
// come from the Latin cut and every Arabic letter falls through to the Arabic.
const playLatinFont = localFont({
  src: [
    { path: "./fonts/GoogleSans/gs-latin-400.woff2", weight: "400" },
    { path: "./fonts/GoogleSans/gs-latin-500.woff2", weight: "500" },
    { path: "./fonts/GoogleSans/gs-latin-700.woff2", weight: "700" },
  ],
  variable: "--font-play-latin",
  display: "swap",
  // No metric fallback: Next would put an adjusted Arial between the two
  // cuts, and Arial has Arabic glyphs, so Arabic would never reach the
  // Arabic cut.
  adjustFontFallback: false,
});
const playArabicFont = localFont({
  src: [
    { path: "./fonts/GoogleSans/gs-arabic-400.woff2", weight: "400" },
    { path: "./fonts/GoogleSans/gs-arabic-500.woff2", weight: "500" },
    { path: "./fonts/GoogleSans/gs-arabic-700.woff2", weight: "700" },
  ],
  variable: "--font-play-arabic",
  display: "swap",
  // No metric fallback: Next would put an adjusted Arial between the two
  // cuts, and Arial has Arabic glyphs, so Arabic would never reach the
  // Arabic cut.
  adjustFontFallback: false,
});

const siteUrl = SITE_URL;
const siteName = SITE_NAME;
const siteTitle = SITE_TITLE;
const siteDescription = SITE_DESCRIPTION;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: siteTitle,
    template: "%s | أكوان",
  },
  description: siteDescription,
  // Declared here rather than as files in `app/`. Next's file convention wrote
  // the .ico out as `sizes="16x16"` at a URL that never changed, so after the
  // favicon was redrawn Google kept showing the old one. Google wants a size
  // that is a multiple of 48px, or an SVG, so the .ico is declared at 48 and
  // a 96px PNG sits beside it. Bump `?v=` whenever favicon.ico is redrawn.
  // The files live in `public/`, not `app/`: kept in both places, each icon
  // would be emitted twice.
  icons: {
    icon: [
      { url: "/favicon.ico?v=2", sizes: "48x48", type: "image/x-icon" },
      { url: "/favicon-96.png", sizes: "96x96", type: "image/png" },
      { url: "/icon.svg", type: "image/svg+xml" },
    ],
    apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
  },
  keywords: [
    "لعبة جماعية",
    "ألعاب لمة",
    "تحدي",
    "أكوان",
    "لعبة عائلية",
    "ألعاب جماعية للجوال",
  ],
  alternates: {
    canonical: "/",
  },
  // Proves to Search Console that this site is ours, so the sitemap can be
  // submitted and indexing requested. Google keeps checking for it, so it stays
  // after verification rather than being removed as a one-off.
  verification: {
    google: "L9fXCw9IwWbWZh_kTHGyCDs3eTBv-ouvi2fhdCvGins",
  },
  openGraph: {
    type: "website",
    locale: "ar_SA",
    siteName,
    url: siteUrl,
    title: siteTitle,
    description: siteDescription,
  },
  twitter: {
    card: "summary_large_image",
    title: siteTitle,
    description: siteDescription,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className={`${displayFont.variable} ${bodyFont.variable} ${lobbyDisplayFont.variable} ${playLatinFont.variable} ${playArabicFont.variable}`}
    >
      {/* The boot script writes the host zoom onto <body> before React does. */}
      <body suppressHydrationWarning>
        <script dangerouslySetInnerHTML={{ __html: hostScaleBootScript() }} />
        <Providers>
          <Layout>{children}</Layout>
        </Providers>
      </body>
    </html>
  );
}
