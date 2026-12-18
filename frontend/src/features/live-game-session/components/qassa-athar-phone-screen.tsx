"use client";

import type { ReactNode } from "react";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { PhoneFrameBody } from "../match/components/stage/phone-frame";
import { PlayerAvatar } from "../match/components/stage/player-badge";
import { RingTimer } from "../match/components/stage/ring-timer";
import { TeamMascot } from "../match/components/stage/team-mascot";
import type {
  QassaAtharAnimalView,
  QassaAtharChip,
} from "../match/qassa-athar.presentation";
import { QassaAtharToneIcon } from "./qassa-athar-tv-screen";

const CHIP_FILL = {
  match: "bg-[#5FD6A0]",
  miss: "bg-[#FFE4DF]",
  hint: "bg-[#F3DFB4]",
} as const;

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
            "flex items-center gap-1.5 whitespace-nowrap rounded-xl border-[2.5px] border-[hsl(var(--brand-navy))] px-3 font-bold leading-[34px]",
            size === "md" ? "text-[18px]" : "text-[16px]",
            CHIP_FILL[chip.tone],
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
      stroke="hsl(var(--brand-navy))"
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
  return (
    <PhoneFrameBody>
      <main
        data-testid="qassa-athar-phone-guess"
        className="box-border flex min-h-0 flex-1 flex-col gap-[min(1.4dvh,11px)] px-[18px] pb-[min(3.3dvh,26px)] pt-1"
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
        <label className="box-border flex h-[min(6.7dvh,52px)] min-h-[44px] flex-none items-center gap-2.5 rounded-2xl border-[3px] border-[hsl(var(--brand-navy))] bg-white px-4 focus-within:shadow-[0_0_0_4px_hsl(var(--brand-gold))]">
          <SearchIcon />
          <input
            type="search"
            value={query}
            onChange={(event) => onQuery(event.target.value)}
            aria-label="ابحث عن حيوان"
            placeholder="اكتب اسم الحيوان"
            autoComplete="off"
            data-testid="qassa-athar-search"
            className="min-w-0 flex-1 border-0 bg-transparent font-play text-[19px] font-medium text-[hsl(var(--brand-navy))] outline-none placeholder:text-brand-slate"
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
                    "box-border flex h-[50px] w-full items-center justify-between rounded-[15px] px-4 font-play text-[20px] font-bold",
                    guessed
                      ? "border-[2.5px] border-dashed border-[#B9AEDD] bg-white text-brand-slate"
                      : cn(
                          "border-[2.5px] border-[hsl(var(--brand-navy))] text-[hsl(var(--brand-navy))]",
                          picked ? "bg-[hsl(var(--brand-gold))]" : "bg-white",
                        ),
                  )}
                >
                  <bdi>{animal.nameAr}</bdi>
                  {guessed ? (
                    <span className="text-[16px] font-medium">اتخمّن قبل</span>
                  ) : (
                    picked && <QassaAtharToneIcon tone="match" size={22} />
                  )}
                </button>
              </li>
            );
          })}
          {!animals.length && (
            <li className="py-3 text-center text-[17px] font-medium text-brand-slate">
              ما لقينا حيوان بهالاسم
            </li>
          )}
        </ul>
        <div className="flex-none">{footer}</div>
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
        className="box-border h-[clamp(48px,8dvh,62px)] w-full rounded-[18px] border-[2.5px] border-dashed border-[#B9AEDD] bg-[#F5F2FD] font-play text-[21px] font-bold text-brand-slate"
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
      className="box-border h-[clamp(52px,9.7dvh,76px)] w-full rounded-[22px] border-[3px] border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] font-play text-[26px] font-bold text-[hsl(var(--brand-navy))] shadow-[5px_6px_0_hsl(var(--brand-navy))] transition-transform active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_2px_0_hsl(var(--brand-navy))] disabled:opacity-60"
    >
      {sending ? "نرسل…" : <bdi>خمّنوا {name}</bdi>}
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
      className="m-0 flex h-[clamp(48px,8dvh,62px)] items-center justify-center gap-2.5 rounded-[18px] bg-[#F5F2FD] font-play text-[20px] font-bold"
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
        className="box-border flex min-h-0 flex-1 flex-col bg-[#F5F2FD] px-[18px] pb-[min(4.4dvh,34px)] pt-[min(2.6dvh,20px)]"
      >
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-[min(1.5dvh,12px)] text-center">
          <span className="block h-[min(16.7dvh,130px)] w-[120px]">
            <TeamMascot slot={slot} className="size-full" />
          </span>
          <h1 className="m-0 break-words font-play text-[30px] font-bold leading-[44px]">
            {title}
          </h1>
          <span className="text-[20px] leading-[31px] text-brand-slate">
            {line}
          </span>
        </div>
        {chips.length > 0 && (
          <>
            <strong className="mb-[min(1.3dvh,10px)] text-[19px] leading-7">
              اللي عرفناه لين الحين
            </strong>
            <QassaAtharChips chips={chips} size="md" />
          </>
        )}
      </main>
    </PhoneFrameBody>
  );
}
