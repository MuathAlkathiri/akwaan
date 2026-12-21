"use client";

import { Pencil } from "lucide-react";
import Image from "next/image";
import { StandaloneHomeLogo } from "@/components/install/standalone-home";
import { useState, type ReactNode } from "react";
import { STICKER } from "@/components/akwaan/sticker";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { TeamMascot } from "../match/components/stage/team-mascot";
import {
  PLAYER_CHARACTER_KEYS,
  PLAYER_CHARACTERS,
  PlayerCharacterIcon,
} from "./player-characters";

/**
 * The phone's way into a room (batch 3): two short screens instead of one long
 * form — your name and character (JoinName), then your team (JoinTeam), where
 * one tap is the join. Plus the screen for a code that did not work
 * (JoinCode).
 *
 * Each is the whole phone: a 100dvh root that is its own size container, so
 * pictures, buttons and gaps shrink with the height (`cqh`, as in the
 * reference) while the text keeps its size and nothing scrolls.
 */

const NAVY = "hsl(var(--brand-navy))";

const RING: Record<TeamSlot, string> = {
  "1": "border-team-1-base bg-[color-mix(in_srgb,hsl(var(--team-1-base))_15%,white)]",
  "2": "border-team-2-base bg-[color-mix(in_srgb,hsl(var(--team-2-base))_16%,white)]",
};
const CARD: Record<TeamSlot, string> = {
  "1": "bg-[color-mix(in_srgb,hsl(var(--team-1-base))_15%,white)]",
  "2": "bg-[color-mix(in_srgb,hsl(var(--team-2-base))_16%,white)]",
};

/** The phone's whole screen, as a size container. */
export function JoinPhone({
  children,
  testId,
}: {
  children: ReactNode;
  testId: string;
}) {
  return (
    <div
      dir="rtl"
      data-testid={testId}
      className="box-border flex h-dvh flex-col overflow-hidden bg-white font-play text-[hsl(var(--brand-navy))] [container-type:size]"
    >
      {children}
    </div>
  );
}

/** The logo, and — while joining — the two steps. */
function JoinHeader({ step }: { step?: 1 | 2 }) {
  return (
    <header className="flex items-center justify-between px-[18px] pt-3">
      <StandaloneHomeLogo>
        <span className="relative block h-12 w-[78px]">
          <Image
            src="/brand/logo-header.svg"
            alt="أكوان"
            fill
            priority
            sizes="78px"
            className="object-contain"
          />
        </span>
      </StandaloneHomeLogo>
      {step && (
        <span
          role="img"
          aria-label={`الخطوة ${step} من 2`}
          className="flex gap-[7px]"
        >
          {[1, 2].map((index) => (
            <i
              key={index}
              className={cn(
                "h-[9px] w-[34px] rounded-[9px] border-2 border-[hsl(var(--brand-navy))]",
                index <= step ? "bg-[hsl(var(--brand-gold))]" : "bg-white",
              )}
            />
          ))}
        </span>
      )}
    </header>
  );
}

const PRIMARY =
  "box-border h-[clamp(48px,9.746cqh,76px)] w-full rounded-[22px] border-[3px] border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] text-[26px] font-bold text-[hsl(var(--brand-navy))] shadow-[5px_6px_0_hsl(var(--brand-navy))] disabled:opacity-60";
/** The white pill: a step back, quieter than the cards and the gold button. */
const SECONDARY = cn(
  "inline-flex h-12 flex-none items-center justify-center gap-2 self-center rounded-full bg-white px-6 text-[19px] text-[hsl(var(--brand-navy))] disabled:opacity-60",
  STICKER.small,
);

/**
 * A line that tells the player what to do next — gold, never red (rules.md);
 * `taken` is the light coral of JoinTaken, for a character lost to someone
 * faster.
 */
function Notice({
  children,
  tone = "gold",
  testId,
}: {
  children: ReactNode;
  tone?: "gold" | "taken";
  testId?: string;
}) {
  return (
    <p
      role="alert"
      data-testid={testId}
      className={cn(
        "m-0 self-start rounded-[13px] border-[2.5px] border-[hsl(var(--brand-navy))] px-3.5 pb-1 pt-0.5 text-[18px] font-medium leading-[30px]",
        tone === "taken" ? "bg-[#FFE4DF]" : "bg-[#FBEFD6]",
      )}
    >
      {children}
    </p>
  );
}

/** JoinName (and JoinTaken): your name, and one of twelve characters. */
export function JoinNameStep({
  name,
  onName,
  nameError,
  character,
  taken,
  onCharacter,
  characterLost,
  notice,
  nextLabel = "التالي",
  busy,
  onNext,
}: {
  name: string;
  onName: (value: string) => void;
  nameError?: string;
  character: string | undefined;
  taken: readonly string[];
  onCharacter: (key: string) => void;
  /** Somebody took the character this player had: JoinTaken. */
  characterLost: boolean;
  /** Anything else the player must know before going on (a full room). */
  notice?: string;
  nextLabel?: string;
  busy?: boolean;
  onNext: () => void;
}) {
  return (
    <JoinPhone testId="join-name">
      <JoinHeader step={1} />
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          onNext();
        }}
        className="box-border flex flex-1 flex-col px-[18px] pb-[min(3.335cqh,26px)] pt-[min(1.284cqh,10px)]"
      >
        <label
          htmlFor="join-name-input"
          className="mb-[min(1.54cqh,12px)] text-[31px] font-bold leading-[45px]"
        >
          وش اسمك؟
        </label>
        <input
          id="join-name-input"
          aria-label="اسمك"
          type="text"
          autoComplete="nickname"
          inputMode="text"
          maxLength={40}
          value={name}
          aria-invalid={Boolean(nameError)}
          aria-describedby={nameError ? "join-name-error" : undefined}
          placeholder="اسمك هنا"
          onChange={(event) => onName(event.target.value)}
          className="box-border h-[clamp(48px,8.464cqh,66px)] w-full rounded-[20px] border-[3px] border-[hsl(var(--brand-navy))] bg-white px-5 text-[25px] font-bold text-[hsl(var(--brand-navy))] placeholder:font-medium placeholder:text-[#9C92C4]"
        />
        {nameError && (
          <p
            id="join-name-error"
            className="m-0 mt-1.5 text-[17px] font-bold text-[#8A5A00]"
          >
            {nameError}
          </p>
        )}
        <h2
          id="join-character-label"
          className={cn(
            "mt-[min(3.335cqh,26px)] text-[23px] font-bold leading-[34px]",
            characterLost ? "mb-1" : "mb-[min(1.54cqh,12px)]",
          )}
        >
          اختر شخصيتك
        </h2>
        {characterLost && (
          <div className="mb-[min(1.54cqh,12px)]">
            <Notice tone="taken" testId="join-character-taken">
              سبقك أحد عليها، اخترنا لك غيرها
            </Notice>
          </div>
        )}
        <div
          role="radiogroup"
          aria-labelledby="join-character-label"
          className="grid grid-cols-4 gap-x-[11px] gap-y-[min(1.412cqh,11px)]"
        >
          {PLAYER_CHARACTER_KEYS.map((key) => {
            const isTaken = taken.includes(key);
            const selected = character === key;
            return (
              <button
                key={key}
                type="button"
                role="radio"
                aria-checked={selected}
                aria-label={PLAYER_CHARACTERS[key].label}
                disabled={isTaken}
                data-character-option={key}
                data-taken={isTaken ? "true" : "false"}
                onClick={() => onCharacter(key)}
                className={cn(
                  "box-border flex h-[clamp(48px,9.746cqh,76px)] items-center justify-center rounded-[20px] bg-white p-0",
                  isTaken
                    ? "cursor-not-allowed border-[2.5px] border-dashed border-[#CFC5EC]"
                    : selected
                      ? "border-[3px] border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] shadow-[3px_4px_0_hsl(var(--brand-navy))]"
                      : "border-[2.5px] border-[hsl(var(--brand-navy))]",
                )}
              >
                <span
                  className={cn(
                    "block size-[min(6.4cqh,50px)] [&_svg]:size-full",
                    isTaken && "opacity-[.28]",
                  )}
                >
                  <PlayerCharacterIcon characterKey={key} size={50} />
                </span>
              </button>
            );
          })}
        </div>
        {notice && (
          <div className="mt-[min(1.54cqh,12px)]">
            <Notice testId="join-notice">{notice}</Notice>
          </div>
        )}
        <div className="mt-auto pt-3">
          <button
            type="submit"
            data-testid="join-next"
            disabled={busy}
            className={PRIMARY}
          >
            {nextLabel}
          </button>
        </div>
      </form>
    </JoinPhone>
  );
}

export interface JoinTeamOption {
  id: string;
  name: string;
  slot: TeamSlot;
  avatarKeys: readonly string[];
  /** The side with fewer players: «ناقصهم لاعب». */
  short: boolean;
  full: boolean;
}

/** JoinTeam: «سارة، مع مين؟» — a tap on a side is the join. */
export function JoinTeamStep({
  name,
  character,
  teams,
  busy,
  notice,
  onTeam,
  onBack,
}: {
  name: string;
  character: string | undefined;
  teams: readonly JoinTeamOption[];
  busy: boolean;
  notice?: string;
  onTeam: (teamId: string) => void;
  onBack: () => void;
}) {
  return (
    <JoinPhone testId="join-team">
      <JoinHeader step={2} />
      <main className="box-border flex flex-1 flex-col px-[18px] pb-[min(3.848cqh,30px)] pt-[min(1.284cqh,10px)]">
        <div className="mb-[min(3.335cqh,26px)] flex items-center gap-3.5">
          <span className="box-border block size-[min(9.233cqh,72px)] flex-none rounded-full border-[3px] border-[hsl(var(--brand-navy))] bg-[#EAE4FA] p-1.5 [&_svg]:size-full">
            <PlayerCharacterIcon characterKey={character} size={56} />
          </span>
          <h1 className="m-0 min-w-0 break-words text-[31px] font-bold leading-[44px]">
            <bdi>{name}</bdi>، مع مين؟
          </h1>
        </div>
        {notice && (
          <div className="mb-3">
            <Notice testId="join-notice">{notice}</Notice>
          </div>
        )}
        <div className="flex min-h-0 flex-1 flex-col gap-[min(3.335cqh,26px)]">
          {teams.map((team) => (
            <button
              key={team.id}
              type="button"
              data-team-option={team.id}
              disabled={busy || team.full}
              onClick={() => onTeam(team.id)}
              className={cn(
                "relative box-border flex w-full min-h-0 flex-1 items-center gap-5 rounded-[30px] border-[3.5px] border-[hsl(var(--brand-navy))] px-[22px] py-[min(1.54cqh,12px)] text-start text-[hsl(var(--brand-navy))] shadow-[5px_7px_0_hsl(var(--brand-navy))] disabled:cursor-default",
                CARD[team.slot],
                team.full && "opacity-60",
              )}
            >
              {(team.short || team.full) && (
                <span
                  data-smaller-team={team.short || undefined}
                  className="absolute -top-4 left-[22px] rounded-full border-[2.5px] border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] px-4 text-[18px] font-bold leading-8"
                >
                  {team.full ? "الفريق مليان" : "ناقصهم لاعب"}
                </span>
              )}
              <span className="block h-[min(15.515cqh,121px)] w-28 flex-none">
                <TeamMascot slot={team.slot} className="size-full" />
              </span>
              <span className="min-w-0">
                <strong
                  className={cn(
                    "block break-words",
                    // A twenty-character name in two lines, not three.
                    team.name.length > 12
                      ? "text-[25px] leading-[36px]"
                      : "text-[31px] leading-[46px]",
                  )}
                >
                  {team.name}
                </strong>
                {team.avatarKeys.length > 0 && (
                  <span className="mt-[min(1.028cqh,8px)] flex">
                    {team.avatarKeys.map((key, index) => (
                      <span
                        key={key}
                        style={{ marginInlineStart: index === 0 ? 0 : -10 }}
                        className={cn(
                          "box-border block size-[min(6.156cqh,48px)] flex-none rounded-full border-[3px] p-px [&_svg]:size-full",
                          RING[team.slot],
                        )}
                      >
                        <PlayerCharacterIcon characterKey={key} size={40} />
                      </span>
                    ))}
                  </span>
                )}
              </span>
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onBack}
          disabled={busy}
          className={cn(SECONDARY, "mt-[min(2.31cqh,18px)]")}
        >
          <Pencil className="size-[18px] flex-none" aria-hidden />
          بغير اسمي أو شخصيتي
        </button>
      </main>
    </JoinPhone>
  );
}

/** JoinCode: the code did not open a room; type it again. */
export function JoinCodeScreen({
  onCode,
}: {
  onCode: (code: string) => void;
}) {
  const [code, setCode] = useState("");
  return (
    <JoinPhone testId="join-code">
      <JoinHeader />
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          const clean = code.replace(/[\s-]+/g, "").toUpperCase();
          if (clean) onCode(clean);
        }}
        className="box-border flex flex-1 flex-col px-[18px] pb-[min(3.848cqh,30px)] pt-[min(1.284cqh,10px)] text-center"
      >
        <div className="flex flex-1 flex-col items-center justify-center gap-[min(1.284cqh,10px)]">
          <span
            aria-hidden
            className="flex size-[min(15.13cqh,118px)] items-center justify-center rounded-full border-4 border-[hsl(var(--brand-navy))] bg-[#FF7B6B]"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke={NAVY}
              strokeWidth="3.2"
              strokeLinecap="round"
              className="size-1/2"
            >
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </span>
          <h1 className="m-0 mt-[min(1.797cqh,14px)] text-[34px] font-bold leading-[50px]">
            الكود ما ضبط
          </h1>
          <p className="m-0 text-balance text-[20px] leading-8 text-[#4A5468]">
            يمكن انتهى، أو فيه حرف غلط
          </p>
          <input
            type="text"
            dir="ltr"
            aria-label="كود الغرفة"
            autoCapitalize="characters"
            autoComplete="off"
            maxLength={7}
            value={code}
            onChange={(event) => setCode(event.target.value.toUpperCase())}
            className="mt-[min(3.335cqh,26px)] box-border h-[clamp(48px,10.002cqh,78px)] w-full rounded-[22px] border-[3px] border-[hsl(var(--brand-navy))] bg-white text-center text-[34px] font-bold uppercase tracking-[7px] text-[hsl(var(--brand-navy))]"
          />
        </div>
        <button type="submit" data-testid="join-code-submit" className={PRIMARY}>
          ادخل
        </button>
        <p className="m-0 mt-[min(2.053cqh,16px)] text-[18px] leading-[27px] text-[#4A5468]">
          أو امسح الباركود من الشاشة
        </p>
      </form>
    </JoinPhone>
  );
}
