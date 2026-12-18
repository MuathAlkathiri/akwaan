import { cn } from "@/lib/utils";

/**
 * The rays the public pages stand on: twelve lavender rays turning around a
 * point, the website's quiet version of a World's rays. A background only.
 */
export const PAGE_RAYS = (at = "50% 100%") =>
  `repeating-conic-gradient(from 0deg at ${at}, #F5F2FD 0deg 15deg, #EBE5FB 15deg 30deg)`;

/**
 * The head of a public page (مبارياتي, الأسعار): its name on a tilted purple
 * sticker over the rays, a line under it, and a navy rule where the page
 * starts. `children` stand above the name (the shop's «قريب» notice).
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
    <div
      data-testid="page-banner"
      style={{ backgroundImage: PAGE_RAYS() }}
      className={cn(
        "box-border flex flex-col items-center gap-[18px] overflow-x-clip border-b-[2.5px] border-[#1B173B] bg-[#F5F2FD] px-[18px] py-7 text-center sm:px-6 sm:pb-10 sm:pt-11",
        className,
      )}
    >
      {children}
      <h1 className="m-0 -rotate-2 rounded-2xl border-[3px] border-[#1B173B] bg-[#7C62D5] px-7 pb-2 pt-[5px] font-display text-[27px] font-extrabold leading-[1.5] text-white shadow-[6px_7px_0_#1B173B] sm:px-9 sm:pb-2.5 sm:pt-1.5 sm:text-[34px]">
        {title}
      </h1>
      <p className="m-0 text-balance text-[17px] leading-[1.7] text-[#4A5468] sm:text-[19px]">
        {lead}
      </p>
    </div>
  );
}

/** The button shape of the public pages: a navy-outlined pill, hard shadow. */
export const PAGE_PILL =
  "box-border inline-flex items-center justify-center whitespace-nowrap rounded-full border-[3px] border-[#1B173B] px-[26px] font-display font-extrabold leading-none text-[#1B173B] shadow-[4px_5px_0_#1B173B] transition-transform duration-150 hover:-translate-y-0.5 no-underline";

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
