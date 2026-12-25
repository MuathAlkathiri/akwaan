import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Providers } from "./providers";
import { Analytics } from "@/components/analytics";
import { Layout } from "@/components/layout";
import { hostScaleBootScript } from "@/components/layout/host-scale";
import "./globals.css";
import {
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_SHORT_NAME,
  SITE_THEME_COLOR,
  SITE_TITLE,
  SITE_URL,
} from "@/lib/site";

// One face for everything a player or visitor reads (owner, 2026-12-20):
// Estedad, at 900 everywhere and at 800 for the question. Which face each
// `font-*` utility means is decided in `globals.css`.

// Each file is Estedad cut at one weight (`scripts/make-estedad-cuts.py`) and
// declared for the whole range, so the weight is chosen here and a lighter
// `font-medium` cannot turn a line thin.
//
// The declarations repeat because Next reads them at build time and takes
// literals only. `size-adjust` fits the face to the sizes the screens were
// written in; the ascent and descent put letters and digits in the middle of
// their line, so they sit centred in buttons and timers.
const estedadFont = localFont({
  src: "./fonts/Estedad/Estedad-Black.woff2",
  weight: "100 900",
  variable: "--font-estedad",
  display: "swap",
  declarations: [
    { prop: "size-adjust", value: "92%" },
    { prop: "ascent-override", value: "117%" },
    { prop: "descent-override", value: "45%" },
    { prop: "line-gap-override", value: "0%" },
  ],
});
// The question's own text and its choices (`font-question`).
const questionFont = localFont({
  src: "./fonts/Estedad/Estedad-ExtraBold.woff2",
  weight: "100 900",
  variable: "--font-estedad-question",
  display: "swap",
  declarations: [
    { prop: "size-adjust", value: "107%" },
    { prop: "ascent-override", value: "105%" },
    { prop: "descent-override", value: "35%" },
    { prop: "line-gap-override", value: "0%" },
  ],
});

// The logo's letters, for the few titles drawn like the logo and nothing else
// (`.akwaan-logo-title` in globals.css). It has one drawing: declaring the
// whole range stops the browser from smearing a fake bold over it.
const logoTitleFont = localFont({
  src: "./fonts/Lalezar/Lalezar-Regular.ttf",
  weight: "100 900",
  variable: "--font-lalezar",
  display: "swap",
  declarations: [
    { prop: "size-adjust", value: "115%" },
    { prop: "ascent-override", value: "92%" },
    { prop: "descent-override", value: "38%" },
    { prop: "line-gap-override", value: "0%" },
  ],
});

// Scores, timers and the count's numbers: Changa's ExtraBold digits and signs
// only (`scripts/make-changa-cut.py`). Anything else falls back to Estedad.
const numberFont = localFont({
  src: "./fonts/Changa/Changa-ExtraBold-digits.woff2",
  weight: "800",
  variable: "--font-changa",
  display: "swap",
});

// The admin's headings and its reading face, and nothing else's, so no public
// page preloads them.
const adminHeadingFont = localFont({
  src: "./fonts/NotoKufiArabic/NotoKufiArabic-Variable.ttf",
  weight: "600 900",
  variable: "--font-kufi",
  display: "swap",
  preload: false,
});
const adminFont = localFont({
  src: "./fonts/ReadexPro/ReadexPro-Variable.ttf",
  weight: "400 700",
  variable: "--font-readex",
  display: "swap",
  preload: false,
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
  // a 96px PNG sits beside it. Bump every `?v=` whenever the icons are redrawn
  // (`scripts/make-brand-images.mjs`); the manifest's have their own.
  // The files live in `public/`, not `app/`: kept in both places, each icon
  // would be emitted twice.
  icons: {
    icon: [
      { url: "/favicon.ico?v=4", sizes: "48x48", type: "image/x-icon" },
      { url: "/favicon-96.png?v=4", sizes: "96x96", type: "image/png" },
      { url: "/icon.svg?v=4", type: "image/svg+xml" },
    ],
    apple: [
      { url: "/apple-icon.png?v=4", sizes: "180x180", type: "image/png" },
    ],
  },
  // iPhone's «إضافة إلى الشاشة الرئيسية»: the name under the icon, and a
  // full-screen window with the default status bar.
  appleWebApp: {
    capable: true,
    title: SITE_SHORT_NAME,
    statusBarStyle: "default",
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

// Next keeps its default width and initial scale. Zoom stays allowed, and no
// `viewport-fit=cover`: that would change every phone screen's layout.
export const viewport: Viewport = {
  themeColor: SITE_THEME_COLOR,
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
      className={`${estedadFont.variable} ${questionFont.variable} ${logoTitleFont.variable} ${numberFont.variable} ${adminHeadingFont.variable} ${adminFont.variable}`}
    >
      {/* The boot script writes the host zoom onto <body> before React does. */}
      <body suppressHydrationWarning>
        <script dangerouslySetInnerHTML={{ __html: hostScaleBootScript() }} />
        <Providers>
          <Layout>{children}</Layout>
          <Analytics />
        </Providers>
      </body>
    </html>
  );
}
