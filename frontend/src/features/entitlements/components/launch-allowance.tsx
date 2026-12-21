"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Gift } from "lucide-react";
import { STICKER } from "@/components/akwaan/sticker";
import { useAuth } from "@/components/auth/auth-provider";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { rememberPostAuthDestination } from "@/features/auth/navigation/post-auth-destination";
import {
  useShopCatalogue,
  type ShopCatalogue,
} from "@/features/payments/api/shop";
import { cn } from "@/lib/utils";
import { useTokenAccount, type TokenAccount } from "../api/token-balance";
import { spokenMatches } from "../spoken-matches";
import { ContactLink } from "./contact-link";
import { GiftCodeForm } from "./gift-code-form";

/** Home, with the code field already open: where a guest lands after signing in. */
const CODE_PARAM = "code";
const HOME_WITH_CODE = `/?${CODE_PARAM}=1`;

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
  const [codeOpen, setCodeOpen] = useState(false);

  // A guest who pressed «عندك كود؟» comes back from signing in to the field
  // itself, not to a page where they have to find it again.
  useEffect(() => {
    if (!isAuthenticated) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get(CODE_PARAM) !== "1") return;
    setCodeOpen(true);
    params.delete(CODE_PARAM);
    const rest = params.toString();
    window.history.replaceState(
      window.history.state,
      "",
      `${window.location.pathname}${rest ? `?${rest}` : ""}${window.location.hash}`,
    );
  }, [isAuthenticated]);

  if (isAdmin) return null;
  // Signed in but not known yet: say nothing rather than guess a number.
  if (isAuthenticated && !account) return null;
  const allowance =
    isAuthenticated && account
      ? playerAllowance(account)
      : guestAllowance(catalogue);
  if (!allowance) return null;

  return (
    <>
      <Ticket
        allowance={allowance}
        email={user?.email}
        onCode={isAuthenticated ? () => setCodeOpen(true) : undefined}
        className={className}
      />
      <Dialog open={isAuthenticated && codeOpen} onOpenChange={setCodeOpen}>
        <DialogContent
          dir="rtl"
          className="max-h-[calc(100dvh/var(--host-zoom,1)_-_2rem)] overflow-y-auto sm:max-w-md"
        >
          <DialogHeader className="text-right sm:text-right">
            <DialogTitle className="font-display text-h3 font-extrabold text-brand-navy">
              حط كودك هنا
            </DialogTitle>
            <DialogDescription className="text-body text-brand-slate">
              اكتبه مثل ما وصلك واضغط «فعّل».
            </DialogDescription>
          </DialogHeader>
          <GiftCodeForm />
        </DialogContent>
      </Dialog>
    </>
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

/** «مباراتين», in the purple the page uses for the word that matters. */
function Count({ of }: { of: number }) {
  return <b className="text-lobby-card-2">{spokenMatches(of)}</b>;
}

/**
 * A ticket stuck under the header: what the player holds on the tinted part,
 * and the code entry on the stub beside it, past the tear line.
 *
 * Always one row. On a phone a second line goes under the title rather than
 * beside it, and the stub breaks in two to match. The extra room on top there
 * is for `LaunchBadge`, which hangs from the logo. The ticket lies over the
 * hero's edge, as the «اختر عوالمك» tag does at its other end, so the hero
 * starts no lower than it must.
 */
function Ticket({
  allowance: { state, title, detail, gift, contact },
  email,
  onCode,
  className,
}: {
  allowance: Allowance;
  email?: string;
  /** Opens the code field. Without it (a guest) the stub leads to signing in. */
  onCode?: () => void;
  className?: string;
}) {
  const twoLines = Boolean(detail || contact);
  const focusRing =
    "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-brand-purple";
  const stub = {
    "data-testid": "launch-allowance-code",
    className: cn(
      "flex min-h-11 shrink-0 items-center justify-center whitespace-nowrap border-s-[2.5px] border-dashed border-brand-navy px-3.5 text-center text-small leading-ui transition-colors hover:bg-brand-wash sm:px-5",
      focusRing,
    ),
    children: (
      <span>
        عندك كود؟{" "}
        <b className={cn("text-lobby-card-2", twoLines && "max-sm:block")}>
          حطه هنا
        </b>
      </span>
    ),
  };
  return (
    <div
      data-testid="launch-allowance"
      data-state={state}
      className={cn(
        "relative z-10 -mb-2 flex justify-center bg-brand-lavender px-4 pt-5 sm:-mb-[1.0625rem] sm:pt-3",
        className,
      )}
    >
      <div
        data-testid="launch-ticket"
        className={cn(
          "flex max-w-full overflow-hidden rounded-[14px] bg-white text-brand-navy",
          STICKER.small,
        )}
      >
        <div className="relative flex min-h-11 items-center justify-center gap-2 bg-lobby-panel px-3.5 py-1 sm:px-5">
          {gift ? <Gift className="size-5 shrink-0" aria-hidden /> : null}
          <div className="flex flex-col text-small leading-ui sm:flex-row sm:items-baseline sm:gap-x-2.5">
            <p className="text-base font-bold leading-ui">{title}</p>
            {detail ? <p>{detail}</p> : null}
            {contact ? (
              // The whole tinted part presses it, so a line of text is still a
              // full-size target.
              <ContactLink
                email={email}
                className={cn(
                  "font-bold text-lobby-card-2 underline underline-offset-4 after:absolute after:inset-0",
                  "focus-visible:outline-none focus-visible:after:ring-[3px] focus-visible:after:ring-inset focus-visible:after:ring-brand-purple",
                )}
              >
                {contact}
              </ContactLink>
            ) : null}
          </div>
        </div>
        {onCode ? (
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={onCode}
            {...stub}
          />
        ) : (
          <Link
            href="/login"
            onClick={() => rememberPostAuthDestination(HOME_WITH_CODE)}
            {...stub}
          />
        )}
      </div>
    </div>
  );
}
