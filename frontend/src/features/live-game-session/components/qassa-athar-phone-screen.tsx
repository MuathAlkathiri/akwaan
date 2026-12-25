"use client";

import { useContext, type ReactNode } from "react";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import sideways from "../match/components/phone-sideways.module.css";
import { PhoneFrameBody } from "../match/components/stage/phone-frame";
import { PlayerAvatar } from "../match/components/stage/player-badge";
import { RingTimer } from "../match/components/stage/ring-timer";
import { ChallengeTeamSlotContext } from "../match/components/stage/stage-context";
import { TeamMascot } from "../match/components/stage/team-mascot";
import type {
  QassaAtharAnimalView,
  QassaAtharChip,
} from "../match/qassa-athar.presentation";
import { PHONE_FIELD, PHONE_GOLD, PHONE_SOFT, PHONE_TITLE } from "./phone-look";
import styles from "./qassa-athar.module.css";
import { QASSA_ATHAR_TONE, QassaAtharToneIcon } from "./qassa-athar-tv-screen";

/** The animal picked: the team's own fill, as in every challenge. */
const PICKED: Record<TeamSlot, string> = {
  "1": "bg-team-1-fill text-team-1-fill-foreground",
  "2": "bg-team-2-fill text-team-2-fill-foreground",
};

/** «اللي عرفناه»: every clue so far, as chips. */
export function QassaAtharChips({
  chips,
  size = "sm",
}: {
  chips: readonly QassaAtharChip[];
  size?: "sm" | "md";
}) {
  if (!chips.length) return null;
  return (
    <ul
      aria-label="اللي عرفناه"
      data-testid="qassa-athar-chips"
      className="m-0 flex list-none flex-wrap gap-2 p-0"
    >
      {chips.map((chip) => (
        <li
          key={chip.key}
          data-tone={chip.tone}
          className={cn(
            "flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 font-bold",
            size === "md"
              ? "text-[18px] leading-[36px]"
              : "text-[16px] leading-[32px]",
            QASSA_ATHAR_TONE[chip.tone],
          )}
        >
          <bdi>{chip.text}</bdi>
          <QassaAtharToneIcon tone={chip.tone} />
        </li>
      ))}
    </ul>
  );
}

function SearchIcon() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="var(--look-ink)"
      strokeWidth="3"
      strokeLinecap="round"
      aria-hidden
      className="flex-none"
    >
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="M16 16l4 4" />
    </svg>
  );
}

/**
 * The deciding phone (and, without the button, a teammate's): what the
 * table has told them so far, the clock, the search field over every animal,
 * and «خمّنوا …» fixed at the bottom. The animal list is the one place on a
 * play phone that scrolls.
 */
export function QassaAtharPhoneGuess({
  chips,
  timer,
  query,
  onQuery,
  animals,
  guessedIds,
  selectedId,
  onSelect,
  footer,
  readOnly = false,
}: {
  chips: readonly QassaAtharChip[];
  timer?: { seconds: number; fraction: number };
  query: string;
  onQuery: (value: string) => void;
  animals: readonly QassaAtharAnimalView[];
  guessedIds: ReadonlySet<string>;
  selectedId?: string;
  onSelect: (id: string) => void;
  /** «خمّنوا …» for the decider; who decides, for a teammate. */
  footer: ReactNode;
  /** A teammate reads the list but cannot pick. */
  readOnly?: boolean;
}) {
  const slot = useContext(ChallengeTeamSlotContext);
  const pickedLook = PICKED[slot ?? "1"];
  return (
    <PhoneFrameBody>
      <main
        data-testid="qassa-athar-phone-guess"
        className={cn(
          "box-border flex min-h-0 flex-1 flex-col gap-[min(1.4dvh,11px)] px-[18px] pb-[min(3.3dvh,26px)] pt-1",
          styles.guess,
        )}
      >
        <div className="flex flex-none items-center gap-3">
          <div className="min-w-0 flex-1">
            <QassaAtharChips chips={chips} />
          </div>
          {timer && (
            <RingTimer
              seconds={timer.seconds}
              fraction={timer.fraction}
              size="phone-sm"
              urgentFrom={10}
            />
          )}
        </div>
        <label
          className={cn(
            PHONE_FIELD,
            "flex h-[min(6.7dvh,52px)] min-h-[44px] flex-none items-center gap-2.5 px-4 focus-within:border-[color:var(--look-gold-deep)]",
          )}
        >
          <SearchIcon />
          <input
            type="search"
            value={query}
            onChange={(event) => onQuery(event.target.value)}
            aria-label="ابحث عن حيوان"
            placeholder="اسم الحيوان"
            autoComplete="off"
            data-testid="qassa-athar-search"
            className="min-w-0 flex-1 border-0 bg-transparent font-play text-[19px] font-bold text-[color:var(--look-ink)] outline-none placeholder:font-medium placeholder:text-[color:var(--look-on-soft)]"
          />
        </label>
        <ul
          aria-label="كل الحيوانات"
          data-testid="qassa-athar-results"
          className="m-0 flex min-h-0 flex-1 list-none flex-col gap-[7px] overflow-y-auto p-0 pb-2"
        >
          {animals.map((animal) => {
            const guessed = guessedIds.has(animal.id);
            const picked = animal.id === selectedId;
            return (
              <li key={animal.id} className="flex-none">
                <button
                  type="button"
                  disabled={guessed || readOnly}
                  aria-pressed={picked}
                  onClick={() => onSelect(animal.id)}
                  data-testid={`qassa-athar-animal-${animal.id}`}
                  className={cn(
                    "box-border flex h-[50px] w-full items-center justify-between rounded-[15px] px-4 text-[21px] font-normal transition-colors [font-family:var(--look-title-font)] motion-reduce:transition-none",
                    guessed
                      ? cn("bg-[var(--look-lavender-soft)]", PHONE_SOFT)
                      : picked
                        ? pickedLook
                        : "bg-white text-[color:var(--look-ink)]",
                  )}
                >
                  <bdi>{animal.nameAr}</bdi>
                  {guessed ? (
                    <span className="font-play text-[16px] font-medium">
                      اتخمّن قبل
                    </span>
                  ) : (
                    picked && <QassaAtharToneIcon tone="match" size={22} />
                  )}
                </button>
              </li>
            );
          })}
          {!animals.length && (
            <li
              className={cn(
                "py-3 text-center text-[17px] font-medium",
                PHONE_SOFT,
              )}
            >
              ما لقينا حيوان بهالاسم
            </li>
          )}
        </ul>
        <div className={cn("flex-none", styles.send)}>{footer}</div>
      </main>
    </PhoneFrameBody>
  );
}

/** «خمّنوا وحيد القرن», or the dashed «اختاروا حيوان» before a pick. */
export function QassaAtharGuessButton({
  name,
  onSubmit,
  disabled,
  sending,
}: {
  name?: string;
  onSubmit: () => void;
  disabled: boolean;
  sending: boolean;
}) {
  if (!name) {
    return (
      <button
        type="button"
        disabled
        data-testid="qassa-athar-submit"
        className={cn(
          PHONE_GOLD,
          "h-[clamp(52px,9.7dvh,72px)] text-[24px]",
        )}
      >
        اختاروا حيوان
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={onSubmit}
      disabled={disabled}
      data-testid="qassa-athar-submit"
      className={cn(PHONE_GOLD, "h-[clamp(52px,9.7dvh,72px)] text-[27px]")}
    >
      {sending ? (
        "نرسل…"
      ) : (
        <bdi className="min-w-0 truncate">خمّنوا {name}</bdi>
      )}
    </button>
  );
}

/** A teammate's footer: who sends the guess, with their character. */
export function QassaAtharDecider({
  name,
  avatarKey,
  slot,
}: {
  name: string;
  avatarKey: string | undefined;
  slot: TeamSlot;
}) {
  return (
    <p
      data-testid="qassa-athar-decider"
      className="m-0 flex h-[clamp(48px,8dvh,62px)] items-center justify-center gap-2.5 rounded-[18px] bg-[var(--look-lavender-soft)] px-3 font-play text-[20px] font-bold"
    >
      <PlayerAvatar avatarKey={avatarKey} slot={slot} size={38} />
      <bdi className="min-w-0 truncate">القرار عند {name}</bdi>
    </p>
  );
}

/**
 * The waiting team's phone: whose turn it is, and what the table has told
 * everyone so far, to think about their next guess.
 */
export function QassaAtharPhoneWait({
  slot,
  title,
  line,
  chips,
}: {
  /** The playing team's colour, for its character. */
  slot: TeamSlot;
  title: ReactNode;
  line: ReactNode;
  chips: readonly QassaAtharChip[];
}) {
  return (
    <PhoneFrameBody tone="lavender">
      <main
        data-testid="qassa-athar-phone-wait"
        className={cn(
          "box-border flex min-h-0 flex-1 flex-col px-[18px] pb-[min(4.4dvh,34px)] pt-[min(2.6dvh,20px)]",
          chips.length > 0 && sideways.page,
        )}
      >
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-[min(1.5dvh,12px)] text-center">
          <span className="block h-[min(16.7dvh,130px)] w-[120px]">
            <TeamMascot slot={slot} className="size-full" />
          </span>
          <h1 className={cn(PHONE_TITLE, "text-[32px] leading-[44px]")}>
            {title}
          </h1>
          <span className={cn("text-[20px] leading-[31px]", PHONE_SOFT)}>
            {line}
          </span>
        </div>
        {chips.length > 0 && (
          <div className={sideways.press}>
            <strong className="mb-[min(1.3dvh,10px)] block text-[21px] font-normal leading-7 [font-family:var(--look-title-font)]">
              اللي عرفناه لين الحين
            </strong>
            <QassaAtharChips chips={chips} size="md" />
          </div>
        )}
      </main>
    </PhoneFrameBody>
  );
}
