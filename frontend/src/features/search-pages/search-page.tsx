import type { ReactNode } from "react";
import Link from "next/link";
import { FaqList, FaqStructuredData } from "@/components/akwaan/faq-list";
import { SitePage } from "@/components/akwaan/site-page";
import { LookButton } from "@/components/look/look-button";
import { LookTitle } from "@/components/look/look-title";
import { SearchPageLinks, type SearchPagePath } from "./search-page-links";

/**
 * The parts of a page that a stranger reaches from a search engine. All of it
 * is server HTML: the answers sit in native disclosures, so a crawler and a
 * reader without scripts get every word.
 */
export function SearchPage({
  path,
  title,
  mark,
  lead,
  picture,
  faq,
  children,
}: {
  path: SearchPagePath;
  title: string;
  /** The end of the title, underlined in gold. */
  mark: string;
  lead: string;
  picture: ReactNode;
  faq: readonly { question: string; answer: string }[];
  children: ReactNode;
}) {
  return (
    <SitePage>
      <FaqStructuredData items={faq} />
      <div className="mx-auto flex w-full max-w-[1116px] flex-col gap-12 px-[18px] pb-20 pt-8 text-body font-black text-white md:gap-[62px] md:pt-14">
        <header className="grid items-center gap-[18px] text-center md:grid-cols-2 md:gap-9 md:text-start">
          <div>
            <LookTitle mark={mark} className="text-[clamp(38px,6vw,68px)]">
              {title}{" "}
            </LookTitle>
            <p className="mx-auto mt-5 max-w-[34em] text-[clamp(17px,1.7vw,21px)] leading-prose text-[color:var(--look-on-soft)] md:mx-0">
              {lead}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3.5 md:justify-start">
              <LookButton asChild className="min-h-[60px] px-10 text-[24px]">
                <Link href="/">العب الحين</Link>
              </LookButton>
              <Link
                href="/try"
                className="inline-flex min-h-11 items-center px-1 text-[color:var(--look-gold)] underline underline-offset-[6px] hover:text-white"
              >
                جرّبها بدون تسجيل
              </Link>
            </div>
          </div>
          {picture}
        </header>

        {children}

        <Section title="أسئلة" mark="تتكرر">
          <div className="mx-auto flex w-full max-w-[760px] flex-col gap-3">
            <FaqList items={faq} />
          </div>
        </Section>

        <SearchPageLinks current={path} />
      </div>
    </SitePage>
  );
}

export function Section({
  title,
  mark,
  children,
}: {
  title: string;
  mark: string;
  children: ReactNode;
}) {
  return (
    <section>
      {/* The title's own style has no margin, so the space is out here. */}
      <div className="mb-7 text-center">
        <LookTitle
          as="h2"
          mark={mark}
          className="text-[clamp(28px,3.4vw,40px)]"
        >
          {title}{" "}
        </LookTitle>
      </div>
      {children}
    </section>
  );
}

/** The World's own planet at the top of its page. */
export function HeroPlanet({
  world,
  alt,
}: {
  world: "anime" | "music";
  alt: string;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/planets/${world}-768.webp`}
      srcSet={`/planets/${world}.webp 320w, /planets/${world}-768.webp 768w`}
      sizes="(min-width: 768px) 400px, 240px"
      alt={alt}
      width={768}
      height={768}
      fetchPriority="high"
      className="mx-auto block h-auto w-full max-w-[240px] md:max-w-[400px]"
    />
  );
}

export function Cards({
  items,
}: {
  items: readonly { name: string; copy: string }[];
}) {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {items.map(({ name, copy }) => (
        <article
          key={name}
          className="rounded-[20px] bg-[var(--look-surface-3)] px-[22px] py-5"
        >
          <h3 className="m-0 text-[22px] text-[color:var(--look-gold)]">
            {name}
          </h3>
          <p className="m-0 mt-1.5">{copy}</p>
        </article>
      ))}
    </div>
  );
}

export function Steps({ items }: { items: readonly string[] }) {
  return (
    <ol className="mx-auto grid max-w-[660px] list-none gap-3.5 p-0">
      {items.map((step, index) => (
        <li key={step} className="flex items-center gap-4 text-[19px]">
          <span
            aria-hidden
            className="grid size-11 shrink-0 place-items-center rounded-full bg-[var(--look-purple)] text-[22px]"
          >
            {index + 1}
          </span>
          {step}
        </li>
      ))}
    </ol>
  );
}

/** Questions whose answers stay hidden until the reader asks for them. */
export function Quiz({
  items,
}: {
  items: readonly { topic: string; question: string; answer: string }[];
}) {
  return (
    <div className="grid items-start gap-3.5 md:grid-cols-2">
      {items.map(({ topic, question, answer }) => (
        <details
          key={question}
          className="group rounded-[20px] bg-[var(--look-surface-3)]"
        >
          <summary className="grid cursor-pointer list-none grid-cols-[1fr_auto] items-center gap-x-3.5 gap-y-0.5 rounded-[20px] px-[22px] py-[18px] [&::-webkit-details-marker]:hidden">
            <small className="col-span-full text-small text-[color:var(--look-lavender)]">
              {topic}
            </small>
            <b className="text-[19px] font-black leading-prose">{question}</b>
            <span className="text-[color:var(--look-gold)] underline underline-offset-[5px] group-open:invisible">
              الجواب
            </span>
          </summary>
          <p className="mx-3.5 mb-3.5 mt-0 rounded-xl bg-[var(--look-right)] px-4 py-2 text-[20px]">
            {answer}
          </p>
        </details>
      ))}
    </div>
  );
}
