import type { Metadata } from "next";
import { ownPage } from "@/lib/page-metadata";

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
  const { title, description, picture } = PAGES[path];
  return {
    title,
    ...ownPage(path, {
      title,
      description,
      image: { url: picture, width: 1200, height: 630, alt: title },
    }),
    // Not linked from anywhere, and out of search until the owner opens it.
    robots: { index: false, follow: false },
  };
}
