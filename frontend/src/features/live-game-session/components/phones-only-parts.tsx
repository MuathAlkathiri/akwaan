import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * What a challenge's phone screen borrows when there is no TV: the question's
 * picture, and the answer over what each player sent.
 */

/** The question's picture on a phone that has no TV beside it. */
export function PhonePicture({
  url,
  alt,
  testId,
  className,
}: {
  url: string;
  alt: string;
  testId: string;
  className?: string;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt={alt}
      data-testid={testId}
      className={cn(
        "box-border block min-h-0 w-full flex-shrink rounded-[20px] bg-[var(--look-lavender-soft)] object-contain",
        className,
      )}
    />
  );
}

/** The right answer over what each player sent. */
export function PhoneAnswers({
  picture,
  rows,
}: {
  picture?: ReactNode;
  rows: ReadonlyArray<{ label: string; value: ReactNode; right?: boolean }>;
}) {
  return (
    <div className="flex min-h-0 w-full flex-col items-center gap-2 pt-1">
      {picture}
      <dl className="m-0 flex w-full flex-none flex-col gap-2">
        {rows.map((row) => (
          <div
            key={row.label}
            className={cn(
              "box-border flex min-h-[clamp(46px,7.6dvh,60px)] items-center justify-between gap-3 rounded-[20px] px-5 py-1.5",
              row.right ? "bg-[var(--look-gold)]" : "bg-white",
            )}
          >
            <dt className="min-w-0 break-words text-start font-play text-[18px] font-medium">
              <bdi>{row.label}</bdi>
            </dt>
            <dd className="m-0 min-w-0 break-words text-end text-[clamp(18px,2.9dvh,22px)] font-extrabold leading-[1.3]">
              {row.value}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
