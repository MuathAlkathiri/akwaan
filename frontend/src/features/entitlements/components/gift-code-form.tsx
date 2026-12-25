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
        className="mb-1.5 block text-small font-bold text-[color:var(--look-ink)]"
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
          className="h-11 min-w-0 flex-1 rounded-2xl border-2 border-[#8a84a8] bg-white px-3 text-small font-bold uppercase tracking-wider text-[color:var(--look-ink)] placeholder:font-semibold placeholder:tracking-normal placeholder:text-[#6b6688] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--look-purple)]"
        />
        <button
          type="submit"
          disabled={!typed || isPending}
          className="h-11 shrink-0 rounded-full bg-[var(--look-gold)] px-5 text-small font-bold text-[color:var(--look-ink)] disabled:bg-[var(--look-lavender-soft)] disabled:text-[#4a4668]"
        >
          {isPending ? "لحظة…" : "فعّل"}
        </button>
      </div>
      {added !== undefined ? (
        <p
          role="status"
          data-testid="gift-code-success"
          className="mt-2 rounded-xl bg-[var(--look-gold)] px-3 py-2 text-small font-bold text-[color:var(--look-ink)]"
        >
          انضافت {spokenMatches(added)} لرصيدك.
        </p>
      ) : null}
      {error ? (
        <p
          role="alert"
          data-testid="gift-code-error"
          className="mt-2 rounded-xl bg-[var(--look-lavender-soft)] px-3 py-2 text-small font-bold text-[color:var(--look-ink)]"
        >
          {error}
        </p>
      ) : null}
    </form>
  );
}
