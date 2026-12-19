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

// Two faces for everything a player or visitor sees (owner, 2026-12-19):
// Lalezar everywhere, Noto Kufi Arabic for the question alone. Which face each
// `font-*` utility means is decided in `globals.css`.

// Lalezar has one drawing. Declaring the whole weight range for it stops the
// browser from smearing a fake bold over it wherever a class asks for 700+.
//
// The declarations repeat in both calls because Next reads them at build time
// and takes literals only. Lalezar is smaller and narrower than the faces it
// replaced (its alef is 0.57em, Google Sans's is 0.80em): `size-adjust` scales
// it back, so a size written as 17px still reads as 17px and fills the width it
// was given. The ascent and descent put letters and digits in the middle of
// their line; the file's own leave them riding high in buttons and timers.
const lalezarFont = localFont({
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
// The same ten digits on one shared width, so a countdown does not shuffle
// sideways. Made by `scripts/make-tabular-digits.py`.
const lalezarDigitsFont = localFont({
  src: "./fonts/Lalezar/Lalezar-TabularDigits.woff2",
  weight: "100 900",
  variable: "--font-lalezar-digits",
  display: "swap",
  // No metric fallback: it would put an Arial that has every letter between
  // these digits and Lalezar.
  adjustFontFallback: false,
  declarations: [
    { prop: "size-adjust", value: "115%" },
    { prop: "ascent-override", value: "92%" },
    { prop: "descent-override", value: "38%" },
    { prop: "line-gap-override", value: "0%" },
  ],
});

// The question's own text and its choices (`font-question`), and the admin's
// headings. A variable font, so the range is what decides whether an 800 lands
// on a real 800 or is quietly clamped to 700.
const questionFont = localFont({
  src: "./fonts/NotoKufiArabic/NotoKufiArabic-Variable.ttf",
  weight: "600 900",
  variable: "--font-kufi",
  display: "swap",
});

// The admin's reading face and nothing else's, so no public page preloads it.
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
      className={`${lalezarFont.variable} ${lalezarDigitsFont.variable} ${questionFont.variable} ${adminFont.variable}`}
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
