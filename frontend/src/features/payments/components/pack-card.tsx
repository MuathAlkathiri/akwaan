import { CoinPile } from "@/components/akwaan/page-banner";
import { LookButton } from "@/components/look/look-button";
import { spokenMatches } from "@/features/entitlements/spoken-matches";
import { cn } from "@/lib/utils";
import type { TokenPack } from "../api/shop";

/** A riyal amount as the shop prints it: whole, or to one decimal. */
export function riyals(amount: number): string {
  const rounded = Math.round(amount * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

/**
 * What a pack saves against buying its Matches one at a time: tokens × the
 * single Match's price − the pack's price. Nothing (undefined) when there is
 * no single-Match price to compare with or the pack saves nothing.
 */
export function packSaving(
  pack: TokenPack,
  singlePrice: number | undefined,
): number | undefined {
  if (singlePrice === undefined || pack.tokens <= 1) return undefined;
  const saving = pack.tokens * singlePrice - pack.priceRiyals;
  return saving > 0 ? Math.round(saving * 10) / 10 : undefined;
}

/**
 * One pack: its coins, its name, its price, what one Match in it costs, and
 * what it saves. Prices come from the catalogue only; nothing is typed here.
 * From `md` up it is a column card; on a phone, one row.
 */
export function PackCard({
  pack,
  singlePrice,
  featured,
  disabled,
  disabledLabel,
  busy,
  onBuy,
}: {
  pack: TokenPack;
  /** The one-Match pack's price, for «توفّرون». */
  singlePrice?: number;
  /** The pack the design lifts: a gold edge and the gold button. */
  featured: boolean;
  disabled: boolean;
  disabledLabel: string;
  busy: boolean;
  onBuy: () => void;
}) {
  const saving = packSaving(pack, singlePrice);
  const perMatch =
    pack.tokens > 1 ? `${riyals(pack.priceRiyals / pack.tokens)} ريال للمباراة` : "";
  const name = spokenMatches(pack.tokens);

  return (
    <li
      data-testid="pack-card"
      data-pack-id={pack.id}
      className={cn(
        "relative box-border flex items-center gap-3.5 rounded-[24px] bg-[var(--look-surface-3)] px-4 pb-4 text-white",
        "md:flex-col md:gap-0 md:rounded-[28px] md:px-[26px] md:pb-7 md:pt-[34px] md:text-center",
        saving ? "pt-[22px]" : "pt-[18px]",
        featured && "ring-2 ring-[var(--look-gold-deep)]",
      )}
    >
      {saving !== undefined && (
        <span
          data-testid="pack-saving"
          className="absolute right-[18px] top-[-16px] whitespace-nowrap rounded-full bg-[var(--look-purple)] px-4 text-[15px] font-bold leading-8 text-white md:right-1/2 md:top-[-18px] md:translate-x-1/2 md:px-5 md:text-[17px] md:leading-9"
        >
          توفّرون {riyals(saving)} ريال
        </span>
      )}

      <span className="hidden md:flex">
        <CoinPile count={pack.tokens} />
      </span>

      {/* Phone: the name and the per-Match line stand together at the start. */}
      <span className="min-w-0 flex-1 md:hidden">
        <strong className="block whitespace-nowrap text-[21px] font-normal leading-[1.6] [font-family:var(--look-title-font)]">
          {name}
        </strong>
        <span className="block text-[15px] leading-6 text-[#d9d9e0]">
          {perMatch}
        </span>
      </span>
      <strong className="mt-3.5 hidden text-[28px] font-normal leading-[1.6] [font-family:var(--look-title-font)] md:block">
        {name}
      </strong>

      <span className="flex items-baseline gap-[5px] md:mt-1 md:gap-2">
        <strong className="akwaan-numeral text-[44px] leading-[54px] md:text-[72px] md:leading-[88px]">
          {riyals(pack.priceRiyals)}
        </strong>
        <span className="text-[15px] font-bold md:text-xl">ريال</span>
      </span>
      <span className="mb-5 hidden min-h-7 text-base leading-7 text-[#d9d9e0] md:block">
        {perMatch}
      </span>

      {disabled ? (
        <span
          aria-disabled="true"
          className="box-border flex min-h-12 max-w-[8.5rem] items-center justify-center rounded-full bg-[var(--look-track)] px-4 py-1 text-center text-sm font-bold leading-tight text-white md:h-[58px] md:w-full md:max-w-none md:whitespace-nowrap md:text-lg"
        >
          {disabledLabel}
        </span>
      ) : (
        <LookButton
          tone={featured ? "gold" : "cream"}
          disabled={busy}
          aria-busy={busy}
          onClick={onBuy}
          className="min-h-12 px-5 text-[19px] md:min-h-[58px] md:w-full md:text-[22px]"
        >
          {busy ? "نفتح الدفع…" : "خذها"}
        </LookButton>
      )}
    </li>
  );
}
