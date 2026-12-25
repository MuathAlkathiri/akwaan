import { LookStage } from "@/components/look/look-stage";
import look from "@/components/look/look.module.css";
import { LookTitle } from "@/components/look/look-title";
import { cn } from "@/lib/utils";

/**
 * The light the public pages stand on: one soft lavender glow around a point.
 * A background only. The name is from the rays it used to be.
 */
export const PAGE_RAYS = (at = "50% 100%") =>
  `radial-gradient(75% 95% at ${at}, #E4DDF7, #F5F2FD 100%)`;

/**
 * The head of a public page (مبارياتي, الأسعار): its name underlined
 * in gold on the charcoal page, and a line under it. `children` (the shop's
 * notices) stand above it on the page's own light ground, not on the dark one.
 */
export function PageBanner({
  title,
  lead,
  children,
  className,
}: {
  title: React.ReactNode;
  lead: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <>
      <div className="flex flex-col items-center px-[18px] pb-4 pt-5 text-center empty:hidden sm:px-6">
        {children}
      </div>
      <LookStage
        data-testid="page-banner"
        glow="#4a2a9e"
        className={cn(
          look.underHeader,
          "box-border flex flex-col items-center gap-[18px] overflow-x-clip px-[18px] py-7 text-center sm:px-6 sm:pb-10 sm:pt-11",
          className,
        )}
      >
        <LookTitle mark={title} className="text-[34px] sm:text-[44px]" />
        <p className="m-0 text-balance text-[17px] leading-[1.7] text-[color:var(--look-on-soft)] sm:text-[19px]">
          {lead}
        </p>
      </LookStage>
    </>
  );
}

/** The button shape of the public pages: a flat pill. */
export const PAGE_PILL =
  "box-border inline-flex items-center justify-center whitespace-nowrap rounded-full border border-[color:var(--look-line)] px-[26px] font-normal [font-family:var(--look-title-font)] leading-none text-[#1B173B] transition-transform duration-150 hover:-translate-y-0.5 no-underline";

/** The Match coin: gold, navy rim, navy spark. */
export function MatchCoin({ size = 44 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="block shrink-0"
    >
      <circle
        cx="12"
        cy="12"
        r="10.7"
        fill="#D9B168"
        stroke="#1B173B"
        strokeWidth="1.5"
      />
      <path
        d="M12 6l1.7 4.3L18 12l-4.3 1.7L12 18l-1.7-4.3L6 12l4.3-1.7z"
        fill="#1B173B"
      />
    </svg>
  );
}

/**
 * A pile of Match coins: one big coin for a single Match, otherwise rows of
 * one, two, three coins (at most six drawn), like the pack art.
 */
export function CoinPile({ count }: { count: number }) {
  if (count <= 1) {
    return (
      <span
        aria-hidden="true"
        className="flex h-28 flex-col items-center justify-end"
      >
        <MatchCoin size={72} />
      </span>
    );
  }
  const rows: number[] = [];
  let left = Math.min(count, 6);
  for (let row = 1; left > 0; row += 1) {
    rows.push(Math.min(row, left));
    left -= row;
  }
  return (
    <span
      aria-hidden="true"
      className="flex h-28 flex-col items-center justify-end"
    >
      {rows.map((coins, row) => (
        <span key={row} className={cn("flex", row > 0 && "-mt-[9px]")}>
          {Array.from({ length: coins }, (_, index) => (
            <span key={index} className={cn(index > 0 && "-ms-1.5")}>
              <MatchCoin />
            </span>
          ))}
        </span>
      ))}
    </span>
  );
}
