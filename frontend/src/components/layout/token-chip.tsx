"use client";

import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { BuyPanel } from "@/features/payments/components/buy-panel";
import {
  playableMatches,
  useTokenAccount,
} from "@/features/entitlements/api/token-balance";
import { ARABIC_NOUNS, arabicCount, arabicNoun } from "@/lib/arabic-plural";

/**
 * How many Matches you have, and the way to get more.
 *
 * It says "مباريات" rather than "توكنز" because that is what one is: the whole
 * product counts in Matches, and a second word for the same thing would make a
 * player wonder whether they are two things.
 *
 * Nothing is shown until the number is known. A chip that says zero while the
 * balance is still loading tells a player they cannot play, which is both wrong
 * and the worst possible thing to be wrong about in the header.
 *
 * It opens the buy panel in place rather than linking to the shop. Running out
 * happens in the middle of an evening with people waiting, and the fix should
 * not begin by taking the host to another page.
 *
 * Players only. An admin account has no Matches and buys none, so the chip
 * would sit in their header reading zero — an alarming number next to a shop
 * neither of them has any use for.
 */
export function TokenChip() {
  const { isAdmin, isAuthenticated } = useAuth();
  const { data: account } = useTokenAccount(isAuthenticated && !isAdmin);
  // What the player can start right now: this week's free Matches plus
  // whatever is on their balance. During the launch month a bare balance
  // would read zero to somebody who can play three times.
  const balance = account ? playableMatches(account) : undefined;
  const [open, setOpen] = useState(false);
  const wrapper = useRef<HTMLDivElement>(null);

  // A click anywhere outside closes it, the way every menu in the header does.
  useEffect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent) => {
      if (!wrapper.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onPointer);
    return () => document.removeEventListener("mousedown", onPointer);
  }, [open]);

  if (!isAuthenticated || isAdmin || balance === undefined) return null;

  // One and two carry no numeral in Arabic — "مباراة واحدة", "مباراتان" — so
  // the design's emphasised digit only exists from three up. Printing "1" next
  // to a noun that already means one is the tell of a translated interface.
  const countsWithNumeral = balance >= 3;

  return (
    <div ref={wrapper} className="relative">
      <button
        type="button"
        onClick={() => setOpen((shown) => !shown)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={`عندك ${arabicCount(balance, ARABIC_NOUNS.match)} — زد مبارياتك`}
        className="box-border inline-flex h-11 items-center gap-2 whitespace-nowrap rounded-full bg-[var(--look-surface-3)] px-3 font-body text-[15px] font-bold text-white outline-none transition-colors duration-150 hover:bg-[var(--look-edge)] focus-visible:ring-[3px] focus-visible:ring-[var(--look-gold)] min-[380px]:px-4"
      >
        <TokenCoins />
        {/* The narrowest phones: the number alone, so the chip fits beside
            the logo and the menu. */}
        <span className="akwaan-numeral min-[380px]:hidden">{balance}</span>
        <span className="hidden min-[380px]:inline">
          عندك{" "}
          {countsWithNumeral ? (
            <>
              <span className="akwaan-numeral">{balance}</span>{" "}
              {arabicNoun(balance, ARABIC_NOUNS.match)}
            </>
          ) : (
            arabicCount(balance, ARABIC_NOUNS.match)
          )}
        </span>
      </button>
      {open ? (
        <div className="fixed inset-x-3 top-20 z-30 flex justify-center sm:absolute sm:inset-x-auto sm:left-0 sm:top-[calc(100%+0.65rem)] sm:block">
          <BuyPanel onClose={() => setOpen(false)} />
        </div>
      ) : null}
    </div>
  );
}

/** The Match coin, as the header draws it. */
function TokenCoins() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="block shrink-0"
    >
      <circle cx="12" cy="12" r="10.5" fill="#D9B168" stroke="#1B173B" strokeWidth="2" />
      <path d="M12 6.5l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z" fill="#1B173B" />
    </svg>
  );
}
