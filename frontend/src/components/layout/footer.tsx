"use client";

import Image from "next/image";
import Link from "next/link";
import { InstallAppEntry } from "@/components/install/install-app-entry";
import { SocialIcon } from "@/components/akwaan/social-icon";
import { PRIMARY_SOCIAL_LINK, SOCIAL_LINKS } from "@/lib/social";
import { SUPPORT_EMAIL } from "@/lib/support";
import { smoothScrollToHash } from "./header";

/**
 * The same destinations the header offers, in the order a visitor is likely to
 * want them. `العوالم` is a section of the home page rather than a route, so it
 * keeps the header's own `/#worlds` target — this file adds no second idea of
 * where a World lives.
 */
const QUICK_LINKS = [
  { label: "الرئيسية", href: "/" },
  // The footer points at the World explainer rather than the home picker:
  // the header already carries "/#worlds" for people who came to play, and a
  // real page is what a search engine can index and rank.
  { label: "العوالم", href: "/worlds" },
  { label: "كيف تلعب", href: "/how-to-play" },
  { label: "الأسعار", href: "/shop" },
  { label: "الأسئلة الشائعة", href: "/faq" },
  { label: "مبارياتي", href: "/matches" },
];

const LEGAL_LINKS = [
  { label: "شروط الاستخدام", href: "/terms" },
  { label: "سياسة الخصوصية", href: "/privacy" },
  { label: "سياسة الاسترجاع", href: "/refund" },
];

/**
 * The close of the page: who Akwaan is, where to go next, and how to reach us.
 *
 * Composed rather than columned. Three equal columns gave the brand exactly as
 * much weight as a list of legal links, which read as a corporate template. Here
 * the mark sits alone on the right and the two utility lists cluster together on
 * the left, dropped a little below it — enough that the eye starts at the brand,
 * not so much that the footer reads as two separate strips.
 *
 * It stays deliberately short. This is the end of a page, not a section of one,
 * so the offset and the grouping do the work that extra height would otherwise
 * be asked to do.
 */
export function Footer() {
  return (
    <footer className="relative z-10 mt-auto overflow-hidden bg-[linear-gradient(var(--look-edge),var(--look-page)_200px)] text-white">
      {/* Narrower than the header's full-bleed width on purpose: at 1440px the
          blocks drifted so far apart they stopped reading as one composition. */}
      <div className="relative mx-auto max-w-[1312px] px-4 pb-8 pt-10 sm:px-8">
        <div className="flex flex-col gap-8 text-right md:flex-row md:items-start md:justify-between md:gap-10">
          {/* Brand — right, and highest on the page. */}
          <div className="md:max-w-[17rem]">
            <div className="relative h-9 w-[6.4rem] sm:h-10 sm:w-28">
              <Image
                src="/brand/logo-header-dark.svg"
                alt="أكوان"
                fill
                sizes="(min-width: 640px) 112px, 102px"
                className="object-contain object-right"
              />
            </div>
            {/* Quieter than the mark, and broken where the sentence breaks. */}
            <p className="mt-3 text-small text-white/75">
              لعبة جماعية تجمع المعرفة،
              <br />
              التحدي والحماس.
            </p>
            {SOCIAL_LINKS.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                {/* One name on every platform, so it is written once. */}
                <p className="w-full text-small font-bold text-white/85">
                  تابعنا <span dir="ltr">{PRIMARY_SOCIAL_LINK.handle}</span>
                </p>
                {SOCIAL_LINKS.map((item) => (
                  <a
                    key={item.id}
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`تابع أكوان على ${item.label} ${item.handle}`}
                    className="inline-flex items-center gap-2 max-lg:min-h-11 rounded-full bg-[var(--look-cream)] px-4 py-2 text-small font-bold text-[color:var(--look-ink)] transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--look-gold)]"
                  >
                    <SocialIcon platform={item.id} />
                    <span>{item.label}</span>
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* The two utility lists, kept together and set a touch lower than the
              brand. The offset is desktop-only: stacked, it would read as a gap. */}
          {/* `me-*` is margin-inline-end, so in RTL it pulls the cluster in from
              the left edge to left-of-centre — close enough that the footer
              reads as one composition rather than two facing corners. */}
          <div className="flex flex-wrap gap-x-12 gap-y-8 sm:gap-x-16 md:mt-[22px] md:me-10 lg:me-24">
            <FooterNav id="footer-quick-links" title="روابط سريعة">
              {QUICK_LINKS.map((item) => (
                <li key={item.href}>
                  <FooterLink href={item.href}>{item.label}</FooterLink>
                </li>
              ))}
              <InstallAppEntry className={FOOTER_LINK_CLASS} />
            </FooterNav>

            <FooterNav id="footer-legal" title="الدعم والقانونية">
              {LEGAL_LINKS.map((item) => (
                <li key={item.href}>
                  <FooterLink href={item.href}>{item.label}</FooterLink>
                </li>
              ))}
              <li>
                <a
                  href={`mailto:${SUPPORT_EMAIL}`}
                  dir="ltr"
                  className={FOOTER_LINK_CLASS}
                >
                  {SUPPORT_EMAIL}
                </a>
              </li>
            </FooterNav>
          </div>
        </div>

        <div className="mt-8 border-t border-white/[.12] pt-5 text-start text-small text-white/65">
          © 2026 أكوان. جميع الحقوق محفوظة.
        </div>
      </div>
    </footer>
  );
}

const FOOTER_LINK_CLASS =
  "inline-block rounded-sm text-body font-semibold text-white/85 underline-offset-[6px] transition-colors hover:text-white hover:underline hover:decoration-[var(--look-gold)] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--look-gold)] max-lg:inline-flex max-lg:min-h-11 max-lg:min-w-11 max-lg:items-center";

/** One titled list of links, so both groups are built the same way. */
function FooterNav({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <nav aria-labelledby={id}>
      <h2
        id={id}
        className="text-body font-black text-[color:var(--look-gold)]"
      >
        {title}
      </h2>
      <ul className="mt-3 list-none space-y-2.5 max-lg:mt-1 max-lg:space-y-0">{children}</ul>
    </nav>
  );
}

function FooterLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      // A hash link glides to its section through the header's helper rather
      // than this file growing a second copy of that behaviour.
      onClick={(event) =>
        href.includes("#") ? smoothScrollToHash(event, href) : undefined
      }
      className={FOOTER_LINK_CLASS}
    >
      {children}
    </Link>
  );
}
