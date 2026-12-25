import Link from "next/link";
import { cn } from "@/lib/utils";
import { LookTitle } from "@/components/look/look-title";
import { SitePage } from "./site-page";

const PAGES = [
  { key: "terms", href: "/terms", label: "شروط الاستخدام" },
  { key: "privacy", href: "/privacy", label: "سياسة الخصوصية" },
  { key: "refund", href: "/refund", label: "سياسة الاسترجاع" },
] as const;

export type LegalPageKey = (typeof PAGES)[number]["key"];

/** A section's anchor, derived from its position so it never drifts. */
export const legalAnchor = (index: number) => `section-${index + 1}`;

/**
 * The one frame all three legal pages share.
 *
 * Deliberately the quietest pages on the site: one column of words, no
 * characters, no decoration. The words are a contract, so the frame only does two things —
 * lets a reader move between the three documents, and jump to a section of
 * the one they are on. The text itself is the page's own and is never
 * rephrased here.
 */
export function LegalShell({
  current,
  title,
  sections,
  children,
}: {
  current: LegalPageKey;
  title: string;
  /** Section titles, in order: they build the «في هذي الصفحة» box. */
  sections: readonly string[];
  children: React.ReactNode;
}) {
  const space = title.lastIndexOf(" ") + 1;
  return (
    <SitePage>
      <main className="mx-auto w-full max-w-[792px] px-4 pb-20 pt-8 text-right sm:pt-12">
        <nav aria-label="الصفحات القانونية" className="flex flex-wrap gap-2.5">
          {PAGES.map((page) => (
            <Link
              key={page.key}
              href={page.href}
              aria-current={page.key === current ? "page" : undefined}
              className={cn(
                "inline-flex min-h-11 items-center rounded-full px-5 text-body font-bold no-underline",
                page.key === current
                  ? "bg-[var(--look-gold)] text-[color:var(--look-ink)]"
                  : "bg-[var(--look-surface-3)] text-white hover:bg-[var(--look-edge)]",
              )}
            >
              {page.label}
            </Link>
          ))}
        </nav>

        <div className="mt-9">
          <LookTitle mark={title.slice(space)}>{title.slice(0, space)}</LookTitle>
        </div>

        <nav
          aria-labelledby="legal-contents"
          className="mt-8 rounded-[20px] bg-[var(--look-surface-3)] p-5"
        >
          <h2
            id="legal-contents"
            className="text-lead font-extrabold text-white"
          >
            في هذي الصفحة
          </h2>
          <ol className="m-0 mt-2 grid list-none p-0 sm:grid-cols-2 sm:gap-x-6">
            {sections.map((section, index) => (
              <li key={section}>
                <a
                  href={`#${legalAnchor(index)}`}
                  className="flex min-h-11 items-center text-body font-semibold text-[color:var(--look-lavender-soft)] underline-offset-4 hover:underline"
                >
                  {index + 1}. {section}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <article className="mt-10 space-y-9 text-body text-[#ececf1]">
          {children}
        </article>
      </main>
    </SitePage>
  );
}

/** One numbered section. The numeral is gold; nothing else is coloured. */
export function LegalSection({
  index,
  title,
  children,
}: {
  index: number;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section id={legalAnchor(index)} className="scroll-mt-28 space-y-3">
      <h2 className="flex items-baseline gap-3 text-h3 font-extrabold text-white">
        <span aria-hidden className="text-[color:var(--look-gold)]">
          {index + 1}
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}
