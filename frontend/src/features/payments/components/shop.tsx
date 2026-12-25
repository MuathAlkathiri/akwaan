"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useAuth } from "@/components/auth/auth-provider";
import { CoinPile } from "@/components/akwaan/page-banner";
import { SitePage } from "@/components/akwaan/site-page";
import { LookButton } from "@/components/look/look-button";
import { LookTitle } from "@/components/look/look-title";
import {
  tokenBalanceQueryKey,
  useTokenBalance,
} from "@/features/entitlements/api/token-balance";
import { spokenMatches } from "@/features/entitlements/spoken-matches";
import { cn } from "@/lib/utils";
import {
  useSettlePurchase,
  useShopCatalogue,
  useStartCheckout,
} from "../api/shop";
import { PackCard, riyals } from "./pack-card";
import { ShopBanner } from "./shop-banner";
import { freeUntilLabel, shopState, type ShopState } from "./shop-state";

/**
 * الأسعار.
 *
 * One page with five faces, chosen by `shopState`. Every price on it comes
 * from GET /payments/packs: the headline is the single Match's price, the
 * «توفّرون» stickers are worked out from it, and nothing is typed in here.
 * A player back from paying sees only the settled screen.
 */
export function Shop() {
  const { isAuthenticated } = useAuth();
  const catalogue = useShopCatalogue();
  const balance = useTokenBalance(isAuthenticated);
  const checkout = useStartCheckout();
  const settlement = useSettlement();

  const freeUntil = freeUntilLabel(catalogue.data?.freeUntil);
  const state = shopState({
    catalogue: catalogue.data,
    balance: balance.data,
    returning: settlement.returning,
  });
  const selling = catalogue.data?.selling ?? false;

  if (state === "settled") {
    return (
      <PaidScreen balance={balance.data} tokensAdded={settlement.tokensAdded} />
    );
  }

  const packs = [...(catalogue.data?.packs ?? [])].sort(
    (left, right) => left.tokens - right.tokens,
  );
  const single = packs.find((pack) => pack.tokens === 1);
  const featuredIndex = packs.length >= 2 ? Math.floor(packs.length / 2) : -1;

  return (
    <SitePage>
      <div
        dir="rtl"
        className="flex flex-col items-center gap-4 px-[18px] pt-7 text-center sm:px-6 sm:pt-11"
      >
        <ShopNotice
          state={state}
          tokensAdded={settlement.tokensAdded}
          freeUntil={freeUntil}
          inviteOnly={catalogue.data?.inviteOnly}
          weeklyFreeMatches={catalogue.data?.weeklyFreeMatches}
        />
        <LookTitle
          mark={
            single ? (
              <>
                <span className="[font-family:var(--look-number-font)]">
                  {riyals(single.priceRiyals)}
                </span>{" "}
                ريال
              </>
            ) : (
              "الأسعار"
            )
          }
          className="text-[34px] sm:text-[44px]"
        >
          {single ? "المباراة بـ" : null}
        </LookTitle>
        <p className="m-0 text-balance text-[17px] leading-[1.7] text-[color:var(--look-on-soft)] sm:text-[19px]">
          في كل مباراة 3 عوالم. واحد يدفع، والشلة كلها تلعب
        </p>
      </div>

      <div className="mx-auto box-border w-full max-w-[1120px] px-[18px] pb-[34px] sm:px-6 sm:pb-14">
        <ul
          aria-label="الباقات"
          className={cn(
            "m-0 mt-[38px] grid list-none grid-cols-1 gap-[30px] p-0 md:mt-12 md:gap-6",
            packs.length === 2
              ? "md:grid-cols-2"
              : packs.length >= 4
                ? "md:grid-cols-4"
                : packs.length === 3
                  ? "md:grid-cols-3"
                  : "md:mx-auto md:max-w-sm",
          )}
        >
          {packs.map((pack, index) => (
            <PackCard
              key={pack.id}
              pack={pack}
              singlePrice={single?.priceRiyals}
              featured={index === featuredIndex}
              disabled={!selling || !isAuthenticated}
              disabledLabel={
                selling
                  ? "سجّل دخولك عشان تشتري"
                  : // No date: selling opens when payments are proven live,
                    // not on a day anybody can promise.
                    "قريب"
              }
              busy={
                checkout.isPending && checkout.variables?.packId === pack.id
              }
              onBuy={() =>
                checkout.mutate(
                  { packId: pack.id },
                  {
                    onSuccess: (url) => {
                      window.location.href = url;
                    },
                  },
                )
              }
            />
          ))}
        </ul>

        {checkout.isError ? (
          <p role="alert" className="mt-6 text-center text-base font-semibold">
            ما قدرنا نفتح صفحة الدفع. جرّب مرة ثانية، وإذا تكرر كلّمنا.
          </p>
        ) : null}

        <Assurances />
      </div>
    </SitePage>
  );
}

/**
 * The line above the price that says why this player is here. While selling
 * is closed it is the gold «قريب» notice; a payment we cannot confirm and an
 * empty balance keep their fuller banners.
 */
function ShopNotice({
  state,
  tokensAdded,
  freeUntil,
  inviteOnly,
  weeklyFreeMatches = 0,
}: {
  state: ShopState;
  tokensAdded?: number;
  freeUntil?: string;
  inviteOnly?: boolean;
  weeklyFreeMatches?: number;
}) {
  if (state === "normal") return null;
  if (state === "free") {
    const line = inviteOnly
      ? "اللعب الحين بكود دعوة، والشراء يفتح قريب"
      : weeklyFreeMatches > 0
        ? `${spokenMatches(weeklyFreeMatches)} ببلاش كل أسبوع${freeUntil ? ` لين ${freeUntil}` : ""}، والشراء يفتح قريب`
        : "أول مباراة علينا، والشراء يفتح قريب";
    return (
      <p
        role="status"
        data-testid="shop-soon"
        className="m-0 mb-1.5 max-w-full rounded-[18px] bg-[var(--look-gold)] px-6 py-2 text-base font-bold leading-[30px] text-[color:var(--look-ink)] sm:text-lg"
      >
        {line}
      </p>
    );
  }
  return (
    <div className="w-full max-w-[52rem] text-start">
      <ShopBanner
        state={state}
        tokensAdded={tokensAdded}
        freeUntil={freeUntil}
        inviteOnly={inviteOnly}
        weeklyFreeMatches={weeklyFreeMatches}
      />
    </div>
  );
}

/** Back from paying, and it landed: the new balance and the way to play. */
function PaidScreen({
  balance,
  tokensAdded,
}: {
  balance?: number;
  tokensAdded?: number;
}) {
  return (
    <SitePage className="justify-center">
      <div
        dir="rtl"
        data-testid="shop-paid"
        role="status"
        className="flex flex-col items-center gap-3 px-[18px] pb-10 pt-[30px] text-center"
      >
        <CoinPile
          count={tokensAdded && tokensAdded > 1 ? Math.min(tokensAdded, 3) : 1}
        />
        <LookTitle
          className="text-[30px] sm:text-[40px]"
          mark={
            balance === undefined ? (
              "وصلت!"
            ) : balance >= 3 ? (
              <>
                <span className="[font-family:var(--look-number-font)]">
                  {balance}
                </span>{" "}
                {spokenMatches(balance).replace(/^\d+\s/, "")}
              </>
            ) : (
              spokenMatches(balance)
            )
          }
        >
          {balance === undefined ? null : "وصلت! صار عندك "}
        </LookTitle>
        <p className="m-0 mb-5 text-[19px] text-[color:var(--look-on-soft)]">
          {tokensAdded
            ? `زدناك ${spokenMatches(tokensAdded)}، يلا نادِ الشلة`
            : "يلا نادِ الشلة"}
        </p>
        <LookButton
          asChild
          className="min-h-[62px] w-[300px] max-w-full text-[24px]"
        >
          <Link href="/">ابدأ مباراة</Link>
        </LookButton>
      </div>
    </SitePage>
  );
}

/** What is true about paying here, and the ways to pay. */
function Assurances() {
  return (
    <>
      <ul className="m-0 mt-[30px] flex list-none flex-wrap justify-center gap-x-[34px] gap-y-2.5 p-0 text-[17px] text-white md:mt-10">
        {[
          "تدفعون مرة وحدة، ما فيه اشتراك",
          "المباريات ما تنتهي",
          "لو خربت عليكم مباراة، نرجعها لكم",
        ].map((line) => (
          <li key={line} className="flex items-center gap-2.5">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              aria-hidden="true"
              className="flex-none"
            >
              <circle cx="12" cy="12" r="10.5" fill="var(--look-right)" />
              <path
                d="M7.5 12.5l3 3 6-6.5"
                fill="none"
                stroke="#fff"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            {line}
          </li>
        ))}
      </ul>
      <ul
        aria-label="طرق الدفع"
        className="m-0 mt-[26px] flex list-none flex-wrap justify-center gap-2 p-0"
      >
        {["مدى", "Visa", "Mastercard", "Apple Pay", "سداد"].map((method) => (
          <li
            key={method}
            dir="ltr"
            className="rounded-[10px] bg-[var(--look-cream)] px-3.5 text-[15px] text-[color:var(--look-ink)] font-bold leading-[34px]"
          >
            {method}
          </li>
        ))}
      </ul>
      {/* The name on the bank statement is the business, not the game. A
          player who does not recognise it opens a dispute with their bank
          instead of writing to us, and that costs far more than this line. */}
      <p className="m-0 mt-[18px] text-center text-[15px] leading-[26px] text-[color:var(--look-on-soft)]">
        اسم النشاط في كشف حسابك غير «أكوان».{" "}
        <Link href="/refund" className="text-[color:var(--look-gold)]">
          سياسة الاسترجاع
        </Link>
      </p>
    </>
  );
}

/**
 * The charge a player may have come back carrying.
 *
 * Asked about once, on arrival. The query string says `status=paid`, and that
 * claim is not read: the server is asked instead, and it reads the charge from
 * the gateway. This is the second of three ways a purchase can land — the
 * webhook is the first, and a sweeper behind both catches the player who
 * closed the tab before any of this ran.
 */
function useSettlement() {
  const params = useSearchParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const settle = useSettlePurchase();
  // Moyasar returns the charge as `id`. `invoice_id` is kept because an
  // invoice redirect has used it, and reading only one of the two is how a
  // paid player lands here carrying proof we then ignore.
  const invoiceId = params.get("id") ?? params.get("invoice_id");
  const asked = useRef<string | null>(null);
  const [outcome, setOutcome] = useState<"settled" | "unsettled" | undefined>();
  const [tokensAdded, setTokensAdded] = useState<number | undefined>();

  useEffect(() => {
    if (!invoiceId || asked.current === invoiceId) return;
    asked.current = invoiceId;
    settle.mutate(invoiceId, {
      onSuccess: (result) => {
        setOutcome(result.granted ? "settled" : "unsettled");
        if (result.granted) setTokensAdded(result.tokens);
        void queryClient.invalidateQueries({ queryKey: tokenBalanceQueryKey });
      },
      onError: () => setOutcome("unsettled"),
      onSettled: () => {
        // Take the charge out of the address bar so a refresh, a shared link
        // or a back button cannot replay it.
        router.replace("/shop");
      },
    });
  }, [invoiceId, settle, queryClient, router]);

  return { returning: outcome, tokensAdded };
}
