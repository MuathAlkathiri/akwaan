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

// Lalezar sets headings and action buttons. It has one weight, so the face is
// declared at 400 and `globals.css` turns off weight synthesis: the many
// `font-black` / `font-extrabold` classes on display text keep Lalezar's own
// heavy strokes instead of a browser-smeared fake bold.
//
// Lalezar draws its letters about a quarter smaller per em than Noto Kufi
// Arabic, the display face it replaced (alef 0.57em against 0.76em). Every
// display size on the site was set against Kufi, so `size-adjust` scales the
// face back up once here instead of resizing ~300 call sites. (Font loader
// options must be literals, so the value is written inline.)
const displayFont = localFont({
  src: "./fonts/Lalezar/Lalezar-Regular.ttf",
  weight: "400",
  variable: "--font-display",
  display: "swap",
  declarations: [{ prop: "size-adjust", value: "125%" }],
});

// The same file at its own size, for the challenge lobby only: its sizes were
// drawn against Lalezar itself, not against Kufi. Same bytes, one download.
const lobbyDisplayFont = localFont({
  src: "./fonts/Lalezar/Lalezar-Regular.ttf",
  weight: "400",
  variable: "--font-lalezar",
  display: "swap",
});

const bodyFont = localFont({
  src: "./fonts/ReadexPro/ReadexPro-Variable.ttf",
  weight: "400 700",
  variable: "--font-body",
  display: "swap",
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
      className={`${displayFont.variable} ${lobbyDisplayFont.variable} ${bodyFont.variable}`}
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
