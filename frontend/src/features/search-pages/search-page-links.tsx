import Link from "next/link";
import type { PublicPath } from "@/lib/site";

/** The pages written for searches that do not name the game. */
const SEARCH_PAGES = [
  { href: "/group-games", label: "ألعاب جماعية" },
  { href: "/guess-the-song", label: "خمّن الأغنية" },
  { href: "/anime-quiz", label: "أسئلة أنمي" },
] as const satisfies readonly { href: PublicPath; label: string }[];

export type SearchPagePath = (typeof SEARCH_PAGES)[number]["href"];

/** One quiet row of links to the search pages, without the page it stands on. */
export function SearchPageLinks({ current }: { current?: SearchPagePath }) {
  return (
    <nav aria-label="صفحات ثانية">
      <ul className="m-0 flex list-none flex-wrap justify-center gap-x-6 p-0">
        {SEARCH_PAGES.filter(({ href }) => href !== current).map(
          ({ href, label }) => (
            <li key={href}>
              <Link
                href={href}
                className="inline-flex min-h-11 items-center text-body font-semibold text-[color:var(--look-lavender-soft)] no-underline underline-offset-[6px] hover:text-white hover:underline hover:decoration-[var(--look-gold)]"
              >
                {label}
              </Link>
            </li>
          ),
        )}
      </ul>
    </nav>
  );
}
