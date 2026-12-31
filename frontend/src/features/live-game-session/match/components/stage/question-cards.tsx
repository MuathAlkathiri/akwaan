import type { ReactNode } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import styles from "./question-cards.module.css";

/** The card being asked about, at the top of its own small deck. */
export function QuestionCard({
  label,
  value,
  testId,
  className,
}: {
  label: string;
  /** «7 ألقاب», once it may be told. */
  value?: string;
  testId?: string;
  className?: string;
}) {
  return (
    <div className={cn(styles.deck, className)}>
      <i aria-hidden />
      <i aria-hidden />
      <div data-long={label.length > 14 ? "true" : "false"}>
        <strong {...(testId ? { "data-testid": testId } : {})}>
          <BidiText>{label}</BidiText>
        </strong>
        {value && (
          <span data-testid="top5-card-value">
            <BidiText>{value}</BidiText>
          </span>
        )}
      </div>
    </div>
  );
}

export interface PlacesRow {
  name: string;
  slot: TeamSlot;
  taken: number;
  /** The same thing in words, for a screen reader. */
  said: string;
  testId: string;
}

/** Each side's places, filled in its own colour as they are taken. */
export function QuestionPlaces({
  rows,
  places,
}: {
  rows: readonly PlacesRow[];
  places: number;
}) {
  return (
    <div className={styles.places}>
      {rows.map((row) => (
        <p key={row.testId} data-testid={row.testId} data-taken={row.taken}>
          <span aria-hidden>
            <bdi>{row.name}</bdi>
          </span>
          <span className="sr-only">{row.said}</span>
          {Array.from({ length: places }, (_unused, index) => (
            <i
              key={index}
              aria-hidden
              data-filled={index < row.taken ? "true" : "false"}
              className={
                index < row.taken
                  ? row.slot === "1"
                    ? "bg-team-1-base"
                    : "bg-team-2-base"
                  : undefined
              }
            />
          ))}
        </p>
      ))}
    </div>
  );
}

/** This side's own cards, and its empty places while the challenge has them. */
export function QuestionHand({
  title,
  cards,
  places,
  mark,
  markTestId,
  testId,
  placeTestId,
}: {
  title: string;
  cards: ReadonlyArray<{ id: string; label: string; marked: boolean }>;
  places?: number | undefined;
  /** Said under a marked card. */
  mark: ReactNode;
  markTestId: string;
  testId: string;
  placeTestId: string;
}) {
  if (!places && cards.length === 0) return null;
  return (
    <section className={styles.hand}>
      <h3>{title}</h3>
      <ul data-testid={testId}>
        {Array.from(
          { length: Math.max(places ?? 0, cards.length) },
          (_unused, index) => {
            const card = cards[index];
            return (
              <li
                key={card?.id ?? `place-${index}`}
                {...(places ? { "data-testid": placeTestId } : {})}
                data-filled={card ? "true" : "false"}
                data-slipped={card?.marked ? "true" : "false"}
              >
                {card && <bdi>{card.label}</bdi>}
                {card?.marked && <small data-testid={markTestId}>{mark}</small>}
              </li>
            );
          },
        )}
      </ul>
    </section>
  );
}
