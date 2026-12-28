"use client";

import Image from "next/image";
import Link from "next/link";
import { InstallAppEntry } from "@/components/install/install-app-entry";
import { SUPPORT_EMAIL } from "@/lib/support";

/** What the header does not carry. */
const LINKS = [
  { label: "الأسئلة الشائعة", href: "/faq" },
  { label: "شروط الاستخدام", href: "/terms" },
  { label: "سياسة الخصوصية", href: "/privacy" },
  { label: "سياسة الاسترجاع", href: "/refund" },
  { label: "مصادر الصور", href: "/picture-credits" },
  { label: "مبارياتي", href: "/matches" },
];

const LINK_CLASS =
  "inline-flex min-h-11 items-center rounded-sm text-base font-semibold text-white/85 no-underline underline-offset-[6px] transition-colors hover:text-white hover:underline hover:decoration-[var(--look-gold)] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--look-gold)]";

/**
 * The close of every page: the mark, one row of links, and the notice. What the
 * header already offers is not repeated, and the social accounts live in
 * «عوالم جاية» on the home only (owner, 2026-12-25).
 */
export function Footer() {
  return (
    <footer className="relative z-10 mt-auto bg-[image:var(--look-grain),linear-gradient(var(--look-edge),var(--look-page)_200px)] text-white">
      <div className="mx-auto grid max-w-[1312px] justify-items-center gap-x-10 gap-y-4 px-4 pb-8 pt-9 text-center sm:px-8 lg:grid-cols-[auto_1fr] lg:items-center lg:pt-11 lg:text-start">
        <div className="relative h-11 w-[7.8rem]">
          <Image
            src="/brand/logo-header-dark.svg"
            alt="أكوان"
            fill
            sizes="125px"
            className="object-contain lg:object-right"
          />
        </div>
        <nav aria-label="روابط" className="lg:justify-self-end">
          <ul className="m-0 flex list-none flex-wrap justify-center gap-x-6 p-0">
            {LINKS.map(({ label, href }) => (
              <li key={href}>
                <Link href={href} className={LINK_CLASS}>
                  {label}
                </Link>
              </li>
            ))}
            <li>
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                dir="ltr"
                className={LINK_CLASS}
              >
                {SUPPORT_EMAIL}
              </a>
            </li>
            <InstallAppEntry className={LINK_CLASS} />
          </ul>
        </nav>
        <div className="w-full space-y-1 border-t border-white/[.12] pt-5 text-small text-white/65 lg:col-span-2">
          {/* The name opens the line on purpose: it is what ties «أكوان» to
              playakwaan.com in a search result, rather than the bare domain. */}
          <p className="m-0">
            أكوان لعبة تحديات جماعية للمّة، وكل عالم له تحديه الخاص. شاشة وحدة
            للكل، جوال لكل لاعب، وفريق ضد فريق.
          </p>
          <p className="m-0">© 2026 أكوان. جميع الحقوق محفوظة.</p>
        </div>
      </div>
    </footer>
  );
}
