import type { Metadata } from "next";
import { ownPage } from "@/lib/page-metadata";
import { cardText } from "./copy";
import { bombResultPath, type BombResult } from "./result-link";

const PAGES = {
  "/bomb": {
    title: "قنبلة أكوان",
    description: "وصلتك قنبلة. عندك 7 ثواني وسؤال واحد، وبعدها ارمها على غيرك",
    picture: "/bomb/link.jpg",
  },
  // No name here: the link itself does not carry one.
  "/bomb/thrown": {
    title: "خويك رمى عليك قنبلة",
    description: "عندك 7 ثواني وسؤال واحد. تمسكها؟",
    picture: "/bomb/link-thrown.jpg",
  },
} as const;

export function bombMetadata(path: keyof typeof PAGES): Metadata {
  const { picture, ...page } = PAGES[path];
  return shown(path, page, picture, page.title);
}

/**
 * A result link: the page's own words with the result's picture. `robots.txt`
 * leaves it open, or X could not read the picture.
 */
export function bombResultMetadata(result: BombResult): Metadata {
  const path = bombResultPath(result);
  const { title, line } = cardText(result);
  return shown(
    path,
    PAGES["/bomb"],
    `${path}/card.png`,
    line ? `${title}، ${line}` : title,
  );
}

function shown(
  path: string,
  { title, description }: { title: string; description: string },
  picture: string,
  alt: string,
): Metadata {
  return {
    title,
    ...ownPage(path, {
      title,
      description,
      image: { url: picture, width: 1200, height: 630, alt },
    }),
    // Not linked from anywhere, and out of search until the owner opens it.
    robots: { index: false, follow: false },
  };
}
