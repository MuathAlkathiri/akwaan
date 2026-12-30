import type { Metadata } from "next";
import { PUBLIC_PAGES, SITE_NAME, type PublicPath } from "@/lib/site";

/** `app/opengraph-image.jpg`, which a page that sets its own `openGraph` drops. */
export const SITE_IMAGE = {
  url: "/opengraph-image.jpg",
  width: 1200,
  height: 630,
  alt: "أكوان — كل جولة لعبة ثانية. خمس شخصيات على كنبة، وكل واحد جواله بيده",
};

/**
 * What only the page itself may say: its address, and that it may be indexed.
 *
 * Neither belongs in the layout. Every page inherits what the layout says, so
 * an address there makes each one a copy of the home page, and a robots value
 * joins the `noindex` Next writes on the 404 page.
 */
export function ownPage(
  path: string,
  page: { title: string; description: string; image: typeof SITE_IMAGE },
) {
  const { title, description, image } = page;
  return {
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      locale: "ar_SA",
      siteName: SITE_NAME,
      url: path,
      title,
      description,
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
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
  } satisfies Metadata;
}

export function pageMetadata(path: PublicPath): Metadata {
  const page = PUBLIC_PAGES[path];
  const title = "named" in page ? page.title : `${page.title} | ${SITE_NAME}`;
  return {
    title: { absolute: title },
    ...ownPage(path, { title, description: page.description, image: SITE_IMAGE }),
  };
}
