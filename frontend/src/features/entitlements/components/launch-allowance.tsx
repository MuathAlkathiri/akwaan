"use client";

import { useState } from "react";
import Link from "next/link";
import { Gift } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { rememberPostAuthDestination } from "@/features/auth/navigation/post-auth-destination";
import { cn } from "@/lib/utils";
import { useShopCatalogue } from "@/features/payments/api/shop";
import { useTokenAccount, type TokenAccount } from "../api/token-balance";
import { moreMatchesMailto } from "../contact";
import { LAUNCH_GIFT_CODE, LAUNCH_GIFT_MATCHES } from "../launch-gift-code";
import { spokenMatches } from "../spoken-matches";
import { GiftCodeForm } from "./gift-code-form";

/**
 * The launch month, as a player meets it on the home page.
 *
 * One strip that answers "can I play, and how much". Two offers can be
 * running, and the server says which: a number of free Matches every week, or
 * (when that number is zero) the one free Match every account starts with,
 * plus a code that adds more. It never mentions a price.
 *
 * Shown only while the campaign is running, which the server decides. A
 * signed-out visitor is told the offer; a signed-in player is told their own
 * number. That the launch is a trial is said once, beside the logo
 * (`LaunchBadge`), not here.
 */
export function LaunchAllowance({ className }: { className?: string }) {
  const { isAdmin, isAuthenticated, user } = useAuth();
  const { data: account } = useTokenAccount(isAuthenticated && !isAdmin);
  const { data: catalogue } = useShopCatalogue();
  // Held here rather than beside the link that opens it: a code that works
  // removes that link, and must not take its own success message with it.
  const [codeOpen, setCodeOpen] = useState(false);

  if (isAdmin) return null;
  // Signed in but not known yet: say nothing rather than guess a number.
  if (isAuthenticated && !account) return null;
  // The closed beta: no free Matches to promise, only a code to ask for.
  if (account?.campaign?.inviteOnly ?? catalogue?.inviteOnly) {
    return (
      <InviteOnlyStrip
        className={className}
        signedIn={isAuthenticated}
        balance={account?.balance ?? 0}
        email={user?.email}
      />
    );
  }

  if (!isAuthenticated || !account) {
    // A guest before the catalogue has answered: say nothing. The server
    // render (which is what a search engine reads) always lands here, and
    // guessing "the free month" there told Google the wrong offer during the
    // closed beta. Nor is there a strip once the campaign is over.
    if (!catalogue?.freeUntil) return null;
    const perWeek = catalogue.weeklyFreeMatches ?? 0;
    return (
      <Strip state="guest" className={className}>
        <p className="text-lead font-bold">
          {perWeek > 0 ? (
            <>
              أول شهر ببلاش:{" "}
              <b className="font-extrabold">{spokenMatches(perWeek)}</b> كل
              أسبوع لكل حساب.
            </>
          ) : (
            <>
              عندك مباراة مجانية <GiftMark /> <CodeHint signedIn={false} />
            </>
          )}
        </p>
      </Strip>
    );
  }

  // The campaign is over (or the server does not report one): no strip.
  if (!account.weekly) return null;
  if (account.weekly.limit > 0) {
    return (
      <WeeklyStrip
        className={className}
        account={account}
        weekly={account.weekly}
        email={user?.email}
      />
    );
  }

  const { balance, firstMatchFree } = account;
  const codeUsed = account.giftCodesRedeemed?.includes(LAUNCH_GIFT_CODE);
  const hint = codeUsed ? null : (
    <CodeHint signedIn onOpen={() => setCodeOpen(true)} />
  );
  return (
    <>
      <Strip
        state={firstMatchFree ? "first" : balance > 0 ? "has" : "out"}
        className={className}
      >
        <p className="text-lead font-bold">
          {firstMatchFree ? (
            <>
              عندك مباراة مجانية <GiftMark />{" "}
              {/* The code is already in: say what it left them with instead. */}
              {codeUsed && balance > 0 ? (
                <>
                  وعندك{" "}
                  <b className="font-extrabold">{spokenMatches(balance)}</b> في
                  رصيدك.
                </>
              ) : null}
            </>
          ) : balance > 0 ? (
            <>
              باقي لك{" "}
              <b className="font-extrabold">{spokenMatches(balance)}</b>{" "}
            </>
          ) : (
            <>خلصت مبارياتك </>
          )}
          {hint}
        </p>
        {!firstMatchFree && balance === 0 && codeUsed ? (
          <ContactLink email={user?.email}>تبي أكثر؟ كلمنا</ContactLink>
        ) : null}
      </Strip>

      <Dialog open={codeOpen} onOpenChange={setCodeOpen}>
        <DialogContent
          dir="rtl"
          className="max-h-[calc(100dvh/var(--host-zoom,1)_-_2rem)] overflow-y-auto sm:max-w-md"
        >
          <DialogHeader className="text-right sm:text-right">
            <DialogTitle className="font-display text-h3 font-extrabold text-brand-navy">
              حط كود {LAUNCH_GIFT_CODE}
            </DialogTitle>
            <DialogDescription className="text-body text-brand-slate">
              تاخذ {spokenMatches(LAUNCH_GIFT_MATCHES)} زيادة لفترة محدودة.
            </DialogDescription>
          </DialogHeader>
          <GiftCodeForm />
        </DialogContent>
      </Dialog>
    </>
  );
}

/** The gift after «مباراة مجانية»: drawn, because the interface carries no emoji. */
function GiftMark() {
  return (
    <Gift className="inline-block size-5 align-[-0.2em]" aria-hidden="true" />
  );
}

/** The sticker every state sits in: gold while there is a Match, lavender once there is none. */
function Strip({
  state,
  className,
  children,
}: {
  state: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      data-testid="launch-allowance"
      data-state={state}
      className={cn(
        "flex flex-wrap items-center justify-center gap-x-4 gap-y-3 rounded-[20px] border-[3px] border-brand-navy px-5 py-3.5 text-center text-brand-navy shadow-[5px_6px_0_hsl(var(--brand-navy))]",
        state.endsWith("out") ? "bg-brand-lavender" : "bg-brand-gold",
        className,
      )}
    >
      {children}
    </div>
  );
}

/**
 * «وإذا حطيت كود BETA تاخذ مباراتين زيادة», with the code itself as the way in.
 *
 * A guest has no balance for a code to land on, so theirs leads to signing in
 * and back here.
 */
function CodeHint({
  signedIn,
  onOpen,
}: {
  signedIn: boolean;
  onOpen?: () => void;
}) {
  const look =
    "-my-2 inline-block whitespace-nowrap py-2 font-extrabold text-brand-navy underline decoration-2 underline-offset-4";
  const label = `كود ${LAUNCH_GIFT_CODE}`;
  return (
    <>
      — وإذا حطيت{" "}
      {signedIn ? (
        <button
          type="button"
          data-testid="launch-allowance-code"
          aria-haspopup="dialog"
          onClick={onOpen}
          className={look}
        >
          {label}
        </button>
      ) : (
        <Link
          href="/login"
          data-testid="launch-allowance-code"
          onClick={() => rememberPostAuthDestination("/")}
          className={look}
        >
          {label}
        </Link>
      )}{" "}
      تاخذ {spokenMatches(LAUNCH_GIFT_MATCHES)} زيادة لفترة محدودة
    </>
  );
}

function ContactLink({
  email,
  children,
}: {
  email?: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={moreMatchesMailto(email)}
      data-testid="launch-allowance-contact"
      className="inline-flex min-h-11 items-center rounded-full border-[3px] border-brand-navy bg-white px-5 text-body font-bold text-brand-navy no-underline transition-transform hover:-translate-y-0.5"
    >
      {children}
    </a>
  );
}

/** A number of free Matches every week: what is left of it, and when it renews. */
function WeeklyStrip({
  className,
  account,
  weekly,
  email,
}: {
  className?: string;
  account: TokenAccount;
  weekly: NonNullable<TokenAccount["weekly"]>;
  email?: string;
}) {
  if (weekly.remaining > 0) {
    return (
      <Strip state="has" className={className}>
        <p className="text-lead font-bold">
          باقي لك{" "}
          <b className="font-extrabold">{spokenMatches(weekly.remaining)}</b>{" "}
          هالأسبوع.
        </p>
      </Strip>
    );
  }
  return (
    <Strip state="out" className={className}>
      <p className="text-lead font-bold">
        خلصت مبارياتك،{" "}
        {weekly.renewsAt
          ? "تتجدد يوم الخميس."
          : "وهذا آخر أسبوع في الشهر المجاني."}
        {account.balance > 0 ? (
          <>
            {" "}
            وعندك{" "}
            <b className="font-extrabold">
              {spokenMatches(account.balance)}
            </b>{" "}
            في رصيدك.
          </>
        ) : null}
      </p>
      <ContactLink email={email}>تبي أكثر؟ كلمنا</ContactLink>
    </Strip>
  );
}

/**
 * The closed beta (HQ-67): the site is open, but a Match needs a balance, and
 * in the beta a balance comes from an invitation code.
 */
function InviteOnlyStrip({
  className,
  signedIn,
  balance,
  email,
}: {
  className?: string;
  signedIn: boolean;
  balance: number;
  email?: string;
}) {
  const state = !signedIn ? "guest" : balance > 0 ? "has" : "out";
  return (
    <Strip state={`invite-${state}`} className={className}>
      {state === "guest" ? (
        <p className="text-lead font-bold">
          التجربة الحالية بالدعوة: سجّل دخولك وحط كود الدعوة وابدأ.
        </p>
      ) : state === "has" ? (
        <p className="text-lead font-bold">
          عندك <b className="font-extrabold">{spokenMatches(balance)}</b> في
          رصيدك.
        </p>
      ) : (
        <>
          <p className="text-lead font-bold">
            التجربة الحالية بالدعوة: حط كود الدعوة من رصيد المباريات فوق.
          </p>
          <ContactLink email={email}>تبي كود؟ كلمنا</ContactLink>
        </>
      )}
    </Strip>
  );
}
