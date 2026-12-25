import type { ReactNode } from "react";

/**
 * Questions that open to their answers. A native disclosure: it opens with a
 * keyboard, a screen reader announces its state, and it needs no script.
 */
export function FaqList({
  items,
}: {
  items: readonly { question: string; answer: ReactNode }[];
}) {
  return items.map(({ question, answer }, index) => (
    <details
      key={question}
      open={index === 0}
      className="group rounded-[20px] bg-[var(--look-surface-3)]"
    >
      <summary className="flex min-h-[4.25rem] cursor-pointer list-none items-center justify-between gap-4 px-5 rounded-[20px] py-3 text-h3 font-extrabold text-white sm:px-6 [&::-webkit-details-marker]:hidden">
        {question}
        <span
          aria-hidden
          className="grid size-9 shrink-0 place-items-center rounded-full bg-[var(--look-track)] text-h3 font-bold leading-none group-open:bg-[var(--look-gold)] group-open:text-[color:var(--look-ink)]"
        >
          <span className="group-open:hidden">+</span>
          <span className="hidden group-open:inline">−</span>
        </span>
      </summary>
      <p className="m-0 px-5 pb-6 text-body text-[#d9d9e0] sm:px-6">{answer}</p>
    </details>
  ));
}

/** The same questions for a search engine: pass the array the page shows. */
export function FaqStructuredData({
  items,
}: {
  items: readonly { question: string; answer: string }[];
}) {
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map(({ question, answer }) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  };
  return (
    <script
      type="application/ld+json"
      // eslint-disable-next-line react/no-danger
      dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
    />
  );
}
