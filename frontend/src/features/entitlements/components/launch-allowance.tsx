"use client";

import { useEffect, useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useRouter } from "next/navigation";
import { Gift, X } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { rememberPostAuthDestination } from "@/features/auth/navigation/post-auth-destination";
import {
  useShopCatalogue,
  type ShopCatalogue,
} from "@/features/payments/api/shop";
import { cn } from "@/lib/utils";
import { useTokenAccount, type TokenAccount } from "../api/token-balance";
import { spokenMatches } from "../spoken-matches";
import { keepPendingGiftCode, takePendingGiftCode } from "../pending-gift-code";
import { GIFT_CODE_MAX_LENGTH, useGiftCode } from "../use-gift-code";
import { ContactLink } from "./contact-link";

/** How long «انضافت مباراتين لرصيدك» stays before the ticket shows the balance. */
const SUCCESS_MS = 4_000;

/** What the ticket says. Every state is these few things and nothing else. */
interface Allowance {
  state: string;
  /** The one thing to read: the free Match, what is left, or that it is over. */
  title: React.ReactNode;
  /** A second line, only where the title is not the whole story. */
  detail?: React.ReactNode;
  gift?: boolean;
  /** «كلمنا», in the states where nothing is left to play. */
  contact?: string;
}

/**
 * The launch month, as a player meets it on the home page.
 *
 * One ticket that answers "can I play, and how much", with a way in for any
 * code beside it. The code entry is the same for everyone and never names a
 * code or says what one gives: codes are handed out for different reasons, and
 * a player holding one must find the field whatever they redeemed before. It
 * never mentions a price either.
 *
 * Shown only while the campaign is running, which the server decides. That the
 * launch is a trial is said once, beside the logo (`LaunchBadge`), not here.
 */
export function LaunchAllowance({ className }: { className?: string }) {
  const { isAdmin, isAuthenticated, user } = useAuth();
  const { data: account } = useTokenAccount(isAuthenticated && !isAdmin);
  const { data: catalogue } = useShopCatalogue();

  if (isAdmin) return null;
  // Signed in but not known yet: say nothing rather than guess a number.
  if (isAuthenticated && !account) return null;
  const allowance =
    isAuthenticated && account
      ? playerAllowance(account)
      : guestAllowance(catalogue);
  if (!allowance) return null;

  return (
    <Ticket
      allowance={allowance}
      email={user?.email}
      signedIn={isAuthenticated}
      className={className}
    />
  );
}

/**
 * What a signed-out visitor is offered.
 *
 * Before the catalogue has answered: nothing. The server render (which is what
 * a search engine reads) always lands here, and guessing "the free month"
 * there told Google the wrong offer during the closed beta. Nor is there a
 * ticket once the campaign is over.
 */
function guestAllowance(catalogue?: ShopCatalogue): Allowance | null {
  if (catalogue?.inviteOnly) {
    return {
      state: "invite-guest",
      title: "التجربة الحالية بالدعوة",
      detail: "سجّل دخولك وحط كود الدعوة وابدأ.",
    };
  }
  if (!catalogue?.freeUntil) return null;
  const perWeek = catalogue.weeklyFreeMatches ?? 0;
  return perWeek > 0
    ? {
        state: "guest",
        gift: true,
        title: "أول شهر ببلاش",
        detail: (
          <>
            <Count of={perWeek} /> كل أسبوع لكل حساب
          </>
        ),
      }
    : { state: "guest", gift: true, title: "عندك مباراة مجانية" };
}

/** What a signed-in player has: their own number, never the offer in general. */
function playerAllowance(account: TokenAccount): Allowance | null {
  const { balance, campaign, firstMatchFree, weekly } = account;
  const inBalance = (
    <>
      و<Count of={balance} /> في رصيدك
    </>
  );

  // The closed beta (HQ-67): a Match needs a balance, and a balance comes from
  // an invitation code.
  if (campaign?.inviteOnly) {
    return balance > 0
      ? {
          state: "invite-has",
          title: (
            <>
              عندك <Count of={balance} /> في رصيدك
            </>
          ),
        }
      : {
          state: "invite-out",
          title: "التجربة الحالية بالدعوة",
          detail: "حط كود الدعوة وابدأ.",
          contact: "تبي كود؟ كلمنا",
        };
  }

  // The campaign is over (or the server does not report one).
  if (!weekly) return null;

  // A number of free Matches every week.
  if (weekly.limit > 0) {
    if (weekly.remaining > 0) {
      return {
        state: "has",
        title: (
          <>
            باقي لك <Count of={weekly.remaining} /> هالأسبوع
          </>
        ),
      };
    }
    return {
      state: "out",
      title: "خلصت مبارياتك",
      detail: (
        <>
          {weekly.renewsAt
            ? "تتجدد يوم الخميس"
            : "وهذا آخر أسبوع في الشهر المجاني"}
          {balance > 0 ? <>، {inBalance}</> : null}
        </>
      ),
      contact: "تبي أكثر؟ كلمنا",
    };
  }

  // One free Match per account, then whatever is in the balance.
  if (firstMatchFree) {
    return {
      state: "first",
      gift: true,
      title: "عندك مباراة مجانية",
      detail: balance > 0 ? inBalance : undefined,
    };
  }
  return balance > 0
    ? {
        state: "has",
        title: (
          <>
            باقي لك <Count of={balance} />
          </>
        ),
      }
    : { state: "out", title: "خلصت مبارياتك", contact: "تبي أكثر؟ كلمنا" };
}

/** «مباراتين», in the gold the dark page keeps for the word that matters. */
function Count({ of }: { of: number }) {
  return <b className="text-[color:var(--look-gold)]">{spokenMatches(of)}</b>;
}

const FOCUS_RING =
  "outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--look-gold)]";
/**
 * The small button on the ticket. Its shape is drawn on the span
 * inside, so the ticket stays slim and the button is still a full-size target.
 */
const CHIP_TARGET =
  "group flex min-h-11 shrink-0 items-center px-1.5 outline-none";
const CHIP =
  "flex h-9 items-center justify-center whitespace-nowrap rounded-[10px] px-3 text-small font-bold leading-none transition-colors group-focus-visible:ring-[3px] group-focus-visible:ring-[var(--look-gold)]";

/**
 * A ticket stuck under the header: what the player holds, and a button that
 * turns the ticket itself into a code field.
 *
 * The field, and the good news after it, lie over what the ticket said rather
 * than replacing it, so the ticket keeps its height and the page stays still.
 * Only a refusal adds a line, below, and moves the hero down rather than cover
 * it. A guest can type too: the code waits in this tab while they sign in, and
 * they press «فعّل» themselves once back.
 *
 * On a phone a second line goes under the title rather than beside it. The
 * extra room on top there is for `LaunchBadge`, which hangs from the logo. The
 * ticket lies over the hero's edge, as the «اختر عوالمك» tag does at its other
 * end, so the hero starts no lower than it must.
 */
function Ticket({
  allowance: { state, title, detail, gift, contact },
  email,
  signedIn,
  className,
}: {
  allowance: Allowance;
  email?: string;
  signedIn: boolean;
  className?: string;
}) {
  const router = useRouter();
  const { code, typed, edit, submit, isPending, added, error } = useGiftCode();
  const [open, setOpen] = useState(false);
  const ticketRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const openerRef = useRef<HTMLButtonElement>(null);
  const errorId = useId();
  const restored = useRef(false);
  const editRef = useRef(edit);
  editRef.current = edit;

  const succeeded = added !== undefined;
  const typing = open && !succeeded;

  // Both moves are flushed so focus lands inside the tap itself: a phone opens
  // its keyboard for nothing later than that.
  const openField = () => {
    flushSync(() => {
      edit(code);
      setOpen(true);
    });
    inputRef.current?.focus({ preventScroll: true });
  };
  const closeField = () => {
    flushSync(() => {
      edit("");
      setOpen(false);
    });
    openerRef.current?.focus({ preventScroll: true });
  };

  // Back from signing in with a code typed before it.
  useEffect(() => {
    if (!signedIn) return;
    const kept = takePendingGiftCode();
    if (!kept) return;
    restored.current = true;
    editRef.current(kept);
    setOpen(true);
  }, [signedIn]);
  useEffect(() => {
    if (!typing || !restored.current) return;
    restored.current = false;
    inputRef.current?.focus({ preventScroll: true });
  }, [typing]);

  // The good news, long enough to read, then the ticket with the new balance.
  useEffect(() => {
    if (!succeeded) return;
    const ticket = ticketRef.current;
    // The field that had the focus is gone; keep the player's place.
    if (document.activeElement === document.body) {
      ticket?.focus({ preventScroll: true });
    }
    const timer = window.setTimeout(() => {
      const hadFocus = document.activeElement === ticket;
      flushSync(() => {
        editRef.current("");
        setOpen(false);
      });
      if (hadFocus) openerRef.current?.focus({ preventScroll: true });
    }, SUCCESS_MS);
    return () => window.clearTimeout(timer);
  }, [succeeded]);

  const send = () => {
    if (signedIn) return submit();
    if (!typed) return;
    keepPendingGiftCode(typed);
    rememberPostAuthDestination("/");
    router.push("/login");
  };

  return (
    <div
      data-testid="launch-allowance"
      data-state={state}
      className={cn(
        "relative z-10 -mb-2 flex justify-center px-4 pt-5 sm:-mb-[1.0625rem] sm:pt-3",
        className,
      )}
    >
      <div
        ref={ticketRef}
        tabIndex={-1}
        data-testid="launch-ticket"
        className={cn(
          "max-w-full overflow-hidden rounded-[14px] bg-[var(--look-surface-2)] text-white outline-none",
          typing && "min-w-[min(21rem,100%)]",
        )}
      >
        <div className="grid *:col-start-1 *:row-start-1">
          <div
            data-testid="launch-ticket-resting"
            className={cn(
              "flex items-center justify-center",
              (typing || succeeded) && "invisible",
            )}
          >
            <div className="relative flex min-h-11 items-center justify-center gap-2 py-1 pe-2 ps-3.5 sm:pe-3 sm:ps-5">
              {gift ? <Gift
                  className="size-5 shrink-0 text-[color:var(--look-gold)]"
                  aria-hidden
                /> : null}
              <div className="flex flex-col text-small leading-ui sm:flex-row sm:items-baseline sm:gap-x-2.5">
                <p className="text-base font-bold leading-ui">{title}</p>
                {detail ? <p>{detail}</p> : null}
                {contact ? (
                  // The whole of this part presses it, so a line of text is
                  // still a full-size target.
                  <ContactLink
                    email={email}
                    className={cn(
                      "font-bold text-[color:var(--look-gold)] underline underline-offset-4 after:absolute after:inset-0 after:rounded-[10px]",
                      "outline-none focus-visible:after:ring-[3px] focus-visible:after:ring-inset focus-visible:after:ring-[var(--look-gold)]",
                    )}
                  >
                    {contact}
                  </ContactLink>
                ) : null}
              </div>
            </div>
            <button
              ref={openerRef}
              type="button"
              data-testid="launch-allowance-code"
              onClick={openField}
              className={CHIP_TARGET}
            >
              <span
                className={cn(
                  CHIP,
                  "bg-[var(--look-edge)] text-white group-hover:brightness-125",
                )}
              >
                عندك كود؟
              </span>
            </button>
          </div>

          {typing ? (
            <form
              data-testid="launch-code-form"
              aria-busy={isPending}
              onSubmit={(event) => {
                event.preventDefault();
                send();
              }}
              onKeyDown={(event) => {
                if (event.key !== "Escape") return;
                event.preventDefault();
                closeField();
              }}
              className="flex min-w-0 items-center"
            >
              <button
                type="button"
                aria-label="إغلاق"
                data-testid="launch-code-close"
                onClick={closeField}
                className={cn(
                  "grid size-11 shrink-0 place-items-center rounded-xl transition-colors hover:bg-[var(--look-edge)] focus-visible:ring-inset",
                  FOCUS_RING,
                )}
              >
                <X className="size-5" strokeWidth={2.5} aria-hidden />
              </button>
              <label className="flex min-h-11 min-w-0 flex-1 cursor-text items-center">
                <input
                  ref={inputRef}
                  dir="ltr"
                  aria-label="الكود"
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? errorId : undefined}
                  data-testid="launch-code-input"
                  value={code}
                  onChange={(event) => edit(event.target.value)}
                  readOnly={isPending}
                  autoComplete="off"
                  autoCapitalize="characters"
                  autoCorrect="off"
                  spellCheck={false}
                  enterKeyHint="go"
                  maxLength={GIFT_CODE_MAX_LENGTH}
                  placeholder="اكتب الكود"
                  className={cn(
                    "h-9 w-full min-w-0 rounded-[10px] bg-white px-2.5 text-right text-base font-bold uppercase tracking-wider text-[color:var(--look-ink)] placeholder:font-semibold placeholder:tracking-normal placeholder:text-brand-plum",
                    FOCUS_RING,
                  )}
                />
              </label>
              <button
                type="submit"
                disabled={!typed || isPending}
                className={CHIP_TARGET}
              >
                <span
                  className={cn(
                    CHIP,
                    "min-w-[4.25rem] bg-[var(--look-gold)] text-[color:var(--look-ink)] group-disabled:bg-[var(--look-edge)] group-disabled:text-[color:var(--look-lavender)]",
                  )}
                >
                  {isPending ? "لحظة…" : "فعّل"}
                </span>
              </button>
            </form>
          ) : null}

          {/* Always in the page, so a screen reader is already listening. */}
          <p
            role="status"
            data-testid="launch-code-status"
            className={
              succeeded
                ? "flex items-center justify-center bg-[var(--look-gold)] px-4 text-center text-base font-bold leading-ui text-[color:var(--look-ink)]"
                : "sr-only"
            }
          >
            {succeeded ? `انضافت ${spokenMatches(added)} لرصيدك` : null}
          </p>
        </div>

        {typing && error ? (
          // As wide as the ticket and no wider, however long the sentence.
          <p
            id={errorId}
            role="alert"
            data-testid="launch-code-error"
            className="w-0 min-w-full bg-[var(--look-surface-3)] px-3.5 py-2 text-center text-small font-bold leading-ui"
          >
            {error}
          </p>
        ) : null}
      </div>
    </div>
  );
}
