import { useId } from "react";
import type { ReviewCandidate } from "./types";

/**
 * What the automated search found against the answer, in its own words. It is
 * sometimes wrong, so this never says the answer is: the owner reads and decides.
 */
export function SearchWarning({
  sources,
}: NonNullable<ReviewCandidate["searchContradiction"]>) {
  const titleId = useId();
  return (
    <section
      aria-labelledby={titleId}
      className="rounded-xl border-2 border-brand-bronze bg-brand-gold-tint px-3 py-2"
    >
      <h2 id={titleId} className="text-body font-bold text-brand-bronze">
        البحث لقى كلام يخالف الجواب
      </h2>
      {sources.length > 0 && (
        // Long pages scroll in here, so the question stays near the top; the
        // source comes first so a long text never hides it.
        <ul tabIndex={0} aria-label="كلام المصادر" className="mt-1 max-h-40 space-y-2 overflow-y-auto">
          {sources.map((source, index) => (
            <li key={index} className="text-small text-brand-navy">
              {source.url && /^https?:\/\//i.test(source.url) ? (
                <a
                  href={source.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex min-h-12 items-center font-bold underline"
                >
                  {source.name ?? source.url.split("/")[2]}
                </a>
              ) : (
                source.name && <p className="font-bold">{source.name}</p>
              )}
              <p dir="auto" className="[overflow-wrap:anywhere]">
                {source.excerpt}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** What the checks could not settle about a question, before it is accepted. */
export function CheckNotes({ notes }: { notes: ReviewCandidate["checkNotes"] }) {
  if (!notes?.length) return null;
  return (
    <ul
      aria-label="انتبه قبل ما تقبل"
      className="space-y-1 rounded-xl bg-brand-gold-tint px-3 py-2 text-small font-bold text-brand-bronze"
    >
      {notes.map(({ text }) => (
        <li key={text} dir="auto" className="[overflow-wrap:anywhere]">
          {text}
        </li>
      ))}
    </ul>
  );
}
