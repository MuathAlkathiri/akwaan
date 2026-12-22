"use client";

import { spokenMatches } from "../spoken-matches";
import { GIFT_CODE_MAX_LENGTH, useGiftCode } from "../use-gift-code";

/**
 * «عندك كود؟» — type it, and know on the spot.
 *
 * Two outcomes and both are sentences: the Matches were added, or the
 * server's own reason why not. The field never guesses at a code's shape; the
 * server is the only thing that knows whether one is real.
 */
export function GiftCodeForm({ className }: { className?: string }) {
  const { code, typed, edit, submit, isPending, added, error } = useGiftCode();

  return (
    <form
      className={className}
      data-testid="gift-code-form"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <label
        htmlFor="gift-code"
        className="mb-1.5 block text-small font-bold text-brand-navy"
      >
        عندك كود؟
      </label>
      <div className="flex gap-2">
        <input
          id="gift-code"
          dir="ltr"
          value={code}
          onChange={(event) => edit(event.target.value)}
          autoComplete="off"
          autoCapitalize="characters"
          maxLength={GIFT_CODE_MAX_LENGTH}
          placeholder="CODE"
          className="h-11 min-w-0 flex-1 rounded-xl border-[3px] border-brand-navy bg-white px-3 text-small font-bold uppercase tracking-wider text-brand-navy placeholder:font-semibold placeholder:tracking-normal placeholder:text-brand-dash focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[hsl(var(--brand-purple))]"
        />
        <button
          type="submit"
          disabled={!typed || isPending}
          className="h-11 shrink-0 rounded-xl border-[3px] border-brand-navy bg-brand-gold px-4 text-small font-bold text-brand-navy disabled:border-brand-dash disabled:bg-brand-wash disabled:text-brand-plum"
        >
          {isPending ? "لحظة…" : "فعّل"}
        </button>
      </div>
      {added !== undefined ? (
        <p
          role="status"
          data-testid="gift-code-success"
          className="mt-2 rounded-xl border-2 border-brand-navy bg-brand-gold px-3 py-2 text-small font-bold text-brand-navy"
        >
          انضافت {spokenMatches(added)} لرصيدك.
        </p>
      ) : null}
      {error ? (
        <p
          role="alert"
          data-testid="gift-code-error"
          className="mt-2 rounded-xl border-2 border-brand-navy bg-brand-lavender px-3 py-2 text-small font-bold text-brand-navy"
        >
          {error}
        </p>
      ) : null}
    </form>
  );
}
