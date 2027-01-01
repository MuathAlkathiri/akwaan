"use client";

import { Pencil } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { StandaloneHomeLogo } from "@/components/install/standalone-home";
import { useState, type KeyboardEvent, type ReactNode } from "react";
import { LookButton } from "@/components/look/look-button";
import { LookCharacter } from "@/components/look/look-character";
import { LookStage } from "@/components/look/look-stage";
import { LookTitle } from "@/components/look/look-title";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { TeamMascot } from "../match/components/stage/team-mascot";
import sideways from "./join-screens.module.css";
import {
  PLAYER_CHARACTER_KEYS,
  PLAYER_CHARACTERS,
  PlayerCharacterIcon,
} from "./player-characters";

/**
 * The phone's way into a room (batch 3): two short screens instead of one long
 * form — your name and character (JoinName), then your team (JoinTeam), where
 * one tap is the join. Plus the screen for a code that did not work
 * (JoinCode), and the one for a server that could not be reached.
 *
 * Each is the whole phone: a 100dvh root that is its own size container, so
 * pictures, buttons and gaps shrink with the height (`cqh`, as in the
 * reference) while the text keeps its size and nothing scrolls. Held sideways,
 * what is stacked stands side by side (`join-screens.module.css`).
 */

const RING: Record<TeamSlot, string> = {
  "1": "bg-team-1-base",
  "2": "bg-team-2-base",
};
const CARD: Record<TeamSlot, string> = {
  "1": "bg-[color-mix(in_srgb,hsl(var(--team-1-base))_34%,var(--look-surface))] ring-team-1-base",
  "2": "bg-[color-mix(in_srgb,hsl(var(--team-2-base))_34%,var(--look-surface))] ring-team-2-base",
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
    <div dir="rtl" className="h-dvh">
      <LookStage
        data-testid={testId}
        className={cn(
          // Nothing scrolls on a normal phone; on a very short one the button must
          // still be within reach.
          "box-border flex h-full flex-col overflow-y-auto overflow-x-hidden font-play [container-type:size]",
          sideways.phone,
        )}
      >
        {children}
      </LookStage>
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
            src="/brand/logo-header-dark.svg"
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
                "h-[9px] w-[34px] rounded-[9px]",
                index <= step ? "bg-[var(--look-gold)]" : "bg-[var(--look-edge)]",
              )}
            />
          ))}
        </span>
      )}
    </header>
  );
}

const PRIMARY =
  "box-border h-[clamp(48px,9.746cqh,72px)] w-full py-0 text-[28px] hover:translate-y-0";
/** The quiet pill: a step back, behind the cards and the gold button. */
const SECONDARY =
  "min-h-12 flex-none gap-2 self-center px-6 py-0 text-[18px] font-bold [font-family:inherit]";
/** Cream, so the one thing to fill in is the brightest on the page. */
const FIELD =
  "box-border w-full rounded-[22px] border-0 bg-[var(--look-cream)] font-bold text-[color:var(--look-ink)] placeholder:font-medium placeholder:text-[color:color-mix(in_srgb,var(--look-ink)_55%,transparent)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--look-gold)]";

/**
 * A line that tells the player what to do next — gold, never red (rules.md);
 * `taken` is the lavender of JoinTaken, for a character lost to someone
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
        "mx-auto my-0 w-fit rounded-[16px] px-3.5 pb-1 pt-0.5 text-center text-[17px] font-bold leading-[28px] text-[color:var(--look-ink)]",
        tone === "taken" ? "bg-[var(--look-lavender-soft)]" : "bg-[var(--look-gold)]",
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
  team,
  onlyStep = false,
  onChangeTeam,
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
  /** The team this player's QR already chose: this screen is then the join. */
  team?: { name: string; slot: TeamSlot };
  /** No team is asked for after it, so there is no second step to count. */
  onlyStep?: boolean;
  /** Left out when there is no other team with room. */
  onChangeTeam?: () => void;
  nextLabel?: string;
  busy?: boolean;
  onNext: () => void;
}) {
  return (
    <JoinPhone testId="join-name">
      <JoinHeader {...(team || onlyStep ? {} : { step: 1 as const })} />
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          onNext();
        }}
        className={cn(
          "mx-auto box-border flex w-full max-w-[560px] flex-1 flex-col px-[18px] pb-[min(3.335cqh,26px)] pt-[min(1.284cqh,10px)]",
          sideways.name,
        )}
      >
        <LookTitle
          mark={<label htmlFor="join-name-input">اسمك؟</label>}
          className="!mb-[clamp(14px,2.6cqh,22px)] text-center text-[34px] leading-[48px]"
        >
          وش{" "}
        </LookTitle>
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
          {...(team
            ? {
                // The open keyboard covers the team's card, so its key only
                // closes it: the join is a tap below the team's name.
                enterKeyHint: "done" as const,
                onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => {
                  if (event.key !== "Enter") return;
                  event.preventDefault();
                  event.currentTarget.blur();
                },
              }
            : {})}
          className={cn(
            FIELD,
            "h-[clamp(48px,8.464cqh,66px)] px-5 text-center text-[25px]",
          )}
        />
        {nameError && (
          <p
            id="join-name-error"
            className="m-0 mt-1.5 text-center text-[17px] font-bold text-[color:var(--look-gold)]"
          >
            {nameError}
          </p>
        )}
        <h2
          id="join-character-label"
          className={cn(
            "mt-[min(3.335cqh,26px)] text-center text-[25px] font-normal leading-[34px] [font-family:var(--look-title-font)]",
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
          className={cn(
            "grid grid-cols-4 gap-x-[11px] gap-y-[min(1.412cqh,11px)]",
            sideways.characters,
          )}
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
                  "box-border flex items-center justify-center rounded-[20px] p-0 transition-transform focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white motion-reduce:transition-none",
                  // Shorter when the team's card has to fit under them.
                  team ? "h-[clamp(44px,8.8cqh,82px)]" : "h-[clamp(48px,10.4cqh,82px)]",
                  isTaken
                    ? "cursor-not-allowed bg-transparent"
                    : selected
                      ? "scale-105 bg-[var(--look-gold)]"
                      : "bg-[var(--look-surface-3)]",
                )}
              >
                <span
                  className={cn(
                    "block size-[clamp(38px,7.4cqh,58px)] [&_svg]:size-full",
                    isTaken && "opacity-[.22]",
                  )}
                >
                  <PlayerCharacterIcon characterKey={key} size={58} />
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
        <div className={cn("mt-auto pt-3", sideways.go)}>
          {team && (
            <div
              className={cn(
                "mb-[min(1.54cqh,12px)] flex items-center gap-2.5 rounded-[20px] py-1 pe-1 ps-3 ring-[3px] ring-inset",
                CARD[team.slot],
              )}
            >
              <TeamMascot
                slot={team.slot}
                className="block h-[44px] w-auto flex-none"
              />
              <p
                role="status"
                data-testid="join-linked-team"
                className="m-0 min-w-0 flex-1 text-[18px] font-bold leading-[24px] text-white [overflow-wrap:anywhere]"
              >
                بتدخل مع <bdi>{team.name}</bdi>
              </p>
              {onChangeTeam && (
                <LookButton
                  tone="cream"
                  disabled={busy}
                  onClick={onChangeTeam}
                  className="min-h-11 flex-none px-4 py-0 text-[17px] font-bold [font-family:inherit] hover:translate-y-0"
                >
                  غيّر الفريق
                </LookButton>
              )}
            </div>
          )}
          <LookButton
            type="submit"
            data-testid="join-next"
            disabled={busy}
            className={PRIMARY}
          >
            {nextLabel}
          </LookButton>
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
  /** Who they are, where the room says so (a mini match). */
  playerNames?: readonly string[];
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
      <main className="mx-auto box-border flex min-h-0 w-full max-w-[760px] flex-1 flex-col px-[18px] pb-[min(3.848cqh,30px)] pt-[min(1.284cqh,10px)]">
        <div
          className={cn(
            "mb-[min(3.335cqh,26px)] flex flex-col items-center text-center",
            sideways.who,
          )}
        >
          {character && (
            <LookCharacter
              characterKey={character}
              pose="phone"
              className="block h-[min(17cqh,132px)] w-auto flex-none"
            />
          )}
          <LookTitle
            mark={<>مين؟</>}
            className={cn(
              "min-w-0 max-w-full [overflow-wrap:anywhere]",
              name.length > 16
                ? "text-[25px] leading-[36px]"
                : "text-[34px] leading-[48px]",
            )}
          >
            <bdi>{name}</bdi>، مع{" "}
          </LookTitle>
        </div>
        {notice && (
          <div className="mb-3">
            <Notice testId="join-notice">{notice}</Notice>
          </div>
        )}
        <div
          className={cn(
            "flex min-h-0 flex-1 flex-col gap-[min(3.335cqh,26px)]",
            sideways.teams,
          )}
        >
          {teams.map((team) => (
            <button
              key={team.id}
              type="button"
              data-team-option={team.id}
              disabled={busy || team.full}
              onClick={() => onTeam(team.id)}
              className={cn(
                "relative box-border flex min-h-0 w-full flex-1 items-center gap-4 rounded-[28px] px-[18px] py-[min(1.54cqh,12px)] text-start text-white ring-[3px] ring-inset transition-transform active:scale-[0.98] focus-visible:outline-none focus-visible:ring-[6px] disabled:cursor-default motion-reduce:transition-none",
                CARD[team.slot],
                team.full && "opacity-60",
              )}
            >
              {(team.short || team.full) && (
                <span
                  data-smaller-team={team.short || undefined}
                  className="absolute -top-3.5 left-[22px] rounded-full bg-[var(--look-gold)] px-4 text-[17px] font-bold leading-[30px] text-[color:var(--look-ink)]"
                >
                  {team.full ? "الفريق مليان" : "ناقصهم لاعب"}
                </span>
              )}
              <TeamMascot
                slot={team.slot}
                className="block h-[min(19cqh,150px)] max-h-full w-[104px] flex-none"
              />
              <span className="min-w-0">
                <strong
                  className={cn(
                    "block font-normal [font-family:var(--look-title-font)] [overflow-wrap:anywhere]",
                    // A twenty-character name in two lines, not three.
                    team.name.length > 12
                      ? "text-[25px] leading-[36px]"
                      : "text-[31px] leading-[46px]",
                  )}
                >
                  {team.name}
                </strong>
                {team.avatarKeys.length > 0 && (
                  <span className="mt-[min(1.028cqh,8px)] flex gap-1">
                    {team.avatarKeys.map((key) => (
                      <span
                        key={key}
                        className={cn(
                          // One line up to a full side: the circles shrink to fit it.
                          "box-border block aspect-square min-w-0 max-w-[clamp(26px,5cqh,40px)] flex-1 rounded-full p-[3px] [&_svg]:size-full",
                          RING[team.slot],
                        )}
                      >
                        <PlayerCharacterIcon characterKey={key} size={40} />
                      </span>
                    ))}
                  </span>
                )}
                {team.playerNames && team.playerNames.length > 0 && (
                  <span className="mt-1 line-clamp-2 text-[17px] font-bold leading-[24px] [overflow-wrap:anywhere]">
                    {team.playerNames.map((player, index) => (
                      <bdi key={index}>
                        {index > 0 && "، "}
                        {player}
                      </bdi>
                    ))}
                  </span>
                )}
              </span>
            </button>
          ))}
        </div>
        <LookButton
          tone="quiet"
          onClick={onBack}
          disabled={busy}
          className={cn(SECONDARY, "mt-[min(2.31cqh,18px)]")}
        >
          <Pencil className="size-[18px] flex-none" aria-hidden />
          بغير اسمي أو شخصيتي
        </LookButton>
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
        className={cn(
          "mx-auto box-border flex w-full max-w-[560px] flex-1 flex-col px-[18px] pb-[min(3.848cqh,30px)] pt-[min(1.284cqh,10px)] text-center",
          sideways.code,
        )}
      >
        <div className="flex flex-1 flex-col items-center justify-center gap-[min(1.284cqh,10px)]">
          <LookCharacter
            characterKey="robot"
            pose="sad"
            className="block h-[min(24cqh,188px)] w-auto"
          />
          <LookTitle
            mark="ما ضبط"
            className="!mt-[min(1.797cqh,14px)] text-[36px] leading-[50px]"
          >
            الكود{" "}
          </LookTitle>
          <p className="m-0 text-balance text-[20px] leading-8 text-[color:var(--look-on-soft)]">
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
            className={cn(
              FIELD,
              "mt-[min(3.335cqh,26px)] h-[clamp(48px,10.002cqh,78px)] font-question text-center text-[30px] uppercase tracking-[7px]",
            )}
          />
        </div>
        <LookButton
          type="submit"
          data-testid="join-code-submit"
          className={PRIMARY}
        >
          ادخل
        </LookButton>
        <p className="m-0 mt-[min(2.053cqh,16px)] text-[18px] leading-[27px] text-[color:var(--look-on-soft)]">
          أو امسح الباركود من الشاشة
        </p>
      </form>
    </JoinPhone>
  );
}

/** A game on phones only closes its door as it begins. */
export function JoinStartedScreen() {
  return (
    <JoinPhone testId="join-started">
      <JoinHeader />
      <div
        role="alert"
        className={cn(
          "mx-auto box-border flex w-full max-w-[560px] flex-1 flex-col px-[18px] pb-[min(3.848cqh,30px)] pt-[min(1.284cqh,10px)] text-center",
          sideways.code,
        )}
      >
        <div className="flex flex-1 flex-col items-center justify-center gap-[min(1.284cqh,10px)]">
          <LookCharacter
            characterKey="robot"
            pose="sad"
            className="block h-[min(24cqh,188px)] w-auto"
          />
          <LookTitle
            mark="بدأت"
            className="!mt-[min(1.797cqh,14px)] text-[36px] leading-[50px]"
          >
            المباراة{" "}
          </LookTitle>
        </div>
        <LookButton asChild className={PRIMARY}>
          <Link href="/mini">العب ضد خويك</Link>
        </LookButton>
      </div>
    </JoinPhone>
  );
}

/** The server could not be reached, which says nothing about the code. */
export function JoinConnectionScreen({ onAgain }: { onAgain: () => void }) {
  return (
    <JoinPhone testId="join-connection">
      <JoinHeader />
      <div
        role="alert"
        className={cn(
          "mx-auto box-border flex w-full max-w-[560px] flex-1 flex-col px-[18px] pb-[min(3.848cqh,30px)] pt-[min(1.284cqh,10px)] text-center",
          sideways.code,
        )}
      >
        <div className="flex flex-1 flex-col items-center justify-center gap-[min(1.284cqh,10px)]">
          <LookCharacter
            characterKey="robot"
            pose="sad"
            className="block h-[min(24cqh,188px)] w-auto"
          />
          <LookTitle
            mark="مرة ثانية"
            className="!mt-[min(1.797cqh,14px)] text-balance text-[32px] leading-[48px]"
          >
            تأكد من اتصالك وجرّب{" "}
          </LookTitle>
        </div>
        <LookButton onClick={onAgain} className={PRIMARY}>
          جرّب مرة ثانية
        </LookButton>
      </div>
    </JoinPhone>
  );
}
