"use client";

import {
  useEffect,
  useState,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { BurntPot } from "../match/components/stage/drawn-phone";
import { PhoneFrameBody } from "../match/components/stage/phone-frame";
import { PlayerAvatar } from "../match/components/stage/player-badge";
import { RingTimer } from "../match/components/stage/ring-timer";
import { TeamMascot } from "../match/components/stage/team-mascot";
import stageStyles from "../match/components/stage/stage.module.css";
import {
  laTahriqhaDishPoints,
  laTahriqhaPointsLabel,
  type LaTahriqhaPantryEntry,
} from "../match/la-tahriqha.presentation";
import { FitLabel, type LabelSizes } from "./fit-label";
import { LaTahriqhaFlame } from "./la-tahriqha-tv-screen";
import styles from "./la-tahriqha.module.css";
import { personPhrase } from "../match/person-phrases";

const NAVY = "hsl(var(--brand-navy))";

/** Names on the eight cards, and on the chosen tiles before the lock. */
const CARD_LABEL: LabelSizes = {
  oneLine: { max: 18, min: 15 },
  twoLineMax: 18,
};
const TILE_LABEL: LabelSizes = {
  oneLine: { max: 22, min: 15 },
  twoLineMax: 18,
};

/** One chosen ingredient on a phone. */
export interface LatChosen {
  key: string;
  label: string;
}

function CrossIcon({ size }: { size: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={NAVY}
      strokeWidth="3.2"
      strokeLinecap="round"
      aria-hidden
      className="flex-none"
    >
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

/**
 * The visible part of the page: with the on-screen keyboard open, the
 * visual viewport is all a player can see.
 */
export function useVisibleViewport(): {
  height: number;
  offsetTop: number;
  layoutHeight: number;
} {
  const read = () =>
    typeof window === "undefined"
      ? { height: 800, offsetTop: 0, layoutHeight: 800 }
      : {
          height: window.visualViewport?.height ?? window.innerHeight,
          offsetTop: window.visualViewport?.offsetTop ?? 0,
          layoutHeight: window.innerHeight,
        };
  // The first render matches the server's; the real numbers land right after.
  const [value, setValue] = useState({
    height: 800,
    offsetTop: 0,
    layoutHeight: 800,
  });
  useEffect(() => {
    const update = () => setValue(read());
    update();
    window.addEventListener("resize", update);
    window.visualViewport?.addEventListener("resize", update);
    window.visualViewport?.addEventListener("scroll", update);
    return () => {
      window.removeEventListener("resize", update);
      window.visualViewport?.removeEventListener("resize", update);
      window.visualViewport?.removeEventListener("scroll", update);
    };
  }, []);
  return value;
}

/** The phone's top: the clock, the dish's name and the line under it. */
export function LatPhoneTop({
  timer,
  dishName,
  line,
  compact = false,
}: {
  timer?: { seconds: number; fraction: number };
  dishName: string;
  line?: ReactNode;
  /** The keyboard is open: one short row. */
  compact?: boolean;
}) {
  return (
    <div
      data-testid="la-tahriqha-phone-top"
      className={cn(
        "flex flex-none items-center px-[18px]",
        compact ? "gap-2.5 pt-1" : "gap-3.5 pt-1",
      )}
    >
      {timer && (
        <span
          className="flex-none"
          style={compact ? ({ zoom: 0.58 } as CSSProperties) : undefined}
        >
          <RingTimer
            seconds={timer.seconds}
            fraction={timer.fraction}
            size="phone-sm"
          />
        </span>
      )}
      <div className="min-w-0 flex-1">
        <strong
          data-testid="la-tahriqha-phone-dish"
          className={cn(
            "block break-words font-question font-bold",
            compact ? "text-[20px] leading-[30px]" : "text-[24px] leading-[35px]",
          )}
        >
          <BidiText>{dishName}</BidiText>
        </strong>
        {line && !compact && (
          <span className="flex min-w-0 items-center gap-2 text-[18px] leading-[27px] text-brand-slate">
            {line}
          </span>
        )}
      </div>
    </div>
  );
}

/** «لو كلها صح تاخذون 4 نقاط» over «وحدة غلط وينحرق الطبق». */
function PointsStatus({ count }: { count: number }) {
  return (
    <div
      role="status"
      data-testid="la-tahriqha-phone-stakes"
      className="text-center text-[21px] font-bold leading-8"
    >
      {count >= 3
        ? `لو كلها صح تاخذون ${laTahriqhaPointsLabel(laTahriqhaDishPoints(count))}`
        : "اكتبوا 3 مكونات على الأقل"}
      <span className="flex items-center justify-center gap-1.5 text-[18px] font-medium leading-7">
        <LaTahriqhaFlame size={22} />
        وحدة غلط وينحرق الطبق
      </span>
    </div>
  );
}

/**
 * Typing (the keyboard open): what is chosen on top with its ×, the box, a
 * refused pick in gold under it, and the pantry's suggestions for what is
 * typed. Fits the visible part of the page, whatever the keyboard leaves.
 */
export function LatPhonePick({
  top,
  chosen,
  max,
  query,
  onQuery,
  inputRef,
  onFocus,
  onBlur,
  onSubmit,
  onRemove,
  suggestions,
  onPick,
  refusal,
  disabled,
  compact,
}: {
  top: ReactNode;
  chosen: readonly LatChosen[];
  max: number;
  query: string;
  onQuery: (value: string) => void;
  inputRef: RefObject<HTMLInputElement>;
  onFocus: () => void;
  onBlur: () => void;
  onSubmit: () => void;
  onRemove: (key: string) => void;
  suggestions: readonly LaTahriqhaPantryEntry[];
  onPick: (entry: LaTahriqhaPantryEntry) => void;
  refusal?: { label: string; message: string; id: number };
  disabled: boolean;
  compact: boolean;
}) {
  // A tap on a chip or a suggestion keeps the box focused: the keyboard
  // stays up and the screen does not jump to the closed layout mid-tap.
  const keepFocus = (event: { preventDefault: () => void }) =>
    event.preventDefault();
  return (
    <PhoneFrameBody>
      {top}
      <main
        data-testid="la-tahriqha-phone-pick"
        className={cn(
          "box-border flex min-h-0 flex-1 flex-col overflow-hidden px-[18px]",
          compact
            ? "gap-[7px] pb-1.5 pt-1.5"
            : "gap-[min(1.54dvh,12px)] pb-[min(1.3dvh,10px)] pt-[min(1.8dvh,14px)]",
        )}
      >
        {chosen.length > 0 && (
          <ul
            aria-label="مكوناتكم"
            data-testid="la-tahriqha-phone-chips"
            className={cn(
              "m-0 flex flex-none list-none gap-2 p-0",
              compact ? "flex-nowrap overflow-x-auto" : "flex-wrap",
            )}
          >
            {chosen.map((item) => (
              <li key={item.key} className="flex-none">
                <button
                  type="button"
                  aria-label={`شيل ${item.label}`}
                  data-testid={`la-tahriqha-chip-${item.key}`}
                  onPointerDown={keepFocus}
                  onMouseDown={keepFocus}
                  onClick={() => onRemove(item.key)}
                  disabled={disabled}
                  className={cn(
                    "flex items-center gap-2 rounded-[14px] border-[2.5px] border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] px-3.5 font-play font-bold text-[hsl(var(--brand-navy))] disabled:opacity-60",
                    compact ? "h-9 text-[17px]" : "h-11 text-[19px]",
                  )}
                >
                  <BidiText>{item.label}</BidiText>
                  <CrossIcon size={16} />
                </button>
              </li>
            ))}
            <li
              className="ms-auto flex-none self-center ps-1 text-[18px] font-bold text-brand-slate"
              data-testid="la-tahriqha-phone-count"
            >
              <bdi dir="ltr">{`${chosen.length}/${max}`}</bdi>
            </li>
          </ul>
        )}
        <form
          className="flex-none"
          onSubmit={(event) => {
            event.preventDefault();
            onSubmit();
          }}
        >
          <input
            ref={inputRef}
            type="text"
            inputMode="text"
            enterKeyHint="done"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            aria-label="اسم المكوّن"
            placeholder="اسم المكوّن"
            data-testid="la-tahriqha-phone-input"
            value={query}
            onChange={(event) => onQuery(event.target.value)}
            onFocus={onFocus}
            onBlur={onBlur}
            disabled={disabled}
            className={cn(
              "box-border w-full rounded-[18px] border-[3px] border-[hsl(var(--brand-navy))] bg-white px-[18px] font-play text-[23px] font-medium text-[hsl(var(--brand-navy))] shadow-[0_0_0_4px_hsl(var(--brand-gold))] outline-none placeholder:font-normal placeholder:text-brand-slate",
              compact ? "h-[50px]" : "h-[min(7.7dvh,60px)] min-h-[50px]",
            )}
          />
        </form>
        {refusal && (
          <div
            key={refusal.id}
            role="alert"
            data-testid="la-tahriqha-phone-refusal"
            className={cn(
              "box-border flex flex-none items-center gap-3 rounded-2xl border-[2.5px] border-[hsl(var(--brand-navy))] bg-[#F8E9C6] px-4 text-[18px] leading-7",
              compact ? "py-1.5" : "py-[min(1.4dvh,11px)]",
              styles.no,
            )}
          >
            <svg width="30" height="30" viewBox="0 0 24 24" aria-hidden className="flex-none">
              <circle
                cx="12"
                cy="12"
                r="10.5"
                fill="hsl(var(--brand-gold))"
                stroke={NAVY}
                strokeWidth="2"
              />
              <path
                d="M12 6.5v7M12 17.2v.1"
                stroke={NAVY}
                strokeWidth="2.8"
                strokeLinecap="round"
              />
            </svg>
            <span className="min-w-0">
              <strong className="block">
                «<BidiText>{refusal.label}</BidiText>»
              </strong>
              {refusal.message}
            </span>
          </div>
        )}
        <ul
          aria-label="اقتراحات"
          data-testid="la-tahriqha-phone-suggestions"
          className={cn(
            "m-0 flex min-h-0 flex-1 list-none flex-col overflow-hidden p-0",
            compact ? "gap-1.5" : "gap-[min(1dvh,8px)]",
          )}
        >
          {suggestions.map((entry) => (
            <li key={entry.key} className="flex-none">
              <button
                type="button"
                data-testid={`la-tahriqha-suggestion-${entry.key}`}
                onPointerDown={keepFocus}
                onMouseDown={keepFocus}
                onClick={() => onPick(entry)}
                disabled={disabled}
                className={cn(
                  "box-border w-full rounded-[15px] border-[2.5px] border-[hsl(var(--brand-navy))] bg-white px-4 text-start font-play text-[20px] font-bold text-[hsl(var(--brand-navy))] disabled:opacity-60",
                  compact ? "h-[44px]" : "h-[clamp(46px,6.4dvh,50px)]",
                )}
              >
                <BidiText>{entry.label}</BidiText>
              </button>
            </li>
          ))}
        </ul>
      </main>
    </PhoneFrameBody>
  );
}

/**
 * The keyboard closed: what is chosen, big, each with its ×, «ضيف الخامس»
 * while there is room, what the set pays, and «ثبّتوا الطبق» from three.
 * A teammate of the captain sees the same set without a single button.
 */
export function LatPhoneReady({
  top,
  chosen,
  onRemove,
  add,
  onLock,
  canLock,
  busy,
  readOnly = false,
}: {
  top: ReactNode;
  chosen: readonly LatChosen[];
  onRemove?: (key: string) => void;
  add?: { label: string; onAdd: () => void };
  onLock?: () => void;
  canLock?: boolean;
  busy?: boolean;
  readOnly?: boolean;
}) {
  const tile =
    "box-border flex h-[clamp(48px,10dvh,78px)] w-full items-center gap-2 rounded-[19px] border-[3px] border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] px-4 font-play text-[22px] font-bold text-[hsl(var(--brand-navy))]";
  return (
    <PhoneFrameBody>
      {top}
      <main
        data-testid={readOnly ? "la-tahriqha-phone-mate" : "la-tahriqha-phone-ready"}
        className={cn(
          "box-border flex min-h-0 flex-1 flex-col justify-between gap-[min(1.54dvh,12px)] px-[18px] pt-[min(2.3dvh,18px)]",
          readOnly ? "pb-[min(5.1dvh,40px)]" : "pb-[min(3.3dvh,26px)]",
        )}
      >
        <div
          role="group"
          aria-label="مكوناتكم"
          className="grid grid-cols-2 gap-[min(1.54dvh,12px)_12px]"
        >
          {chosen.map((item) =>
            readOnly || !onRemove ? (
              <div
                key={item.key}
                data-testid={`la-tahriqha-tile-${item.key}`}
                className={cn(tile, "justify-center")}
              >
                <span className="flex min-w-0 flex-1 items-center justify-center self-stretch">
                  <FitLabel text={item.label} sizes={TILE_LABEL} />
                </span>
              </div>
            ) : (
              <button
                key={item.key}
                type="button"
                aria-label={`شيل ${item.label}`}
                data-testid={`la-tahriqha-tile-${item.key}`}
                disabled={busy}
                onClick={() => onRemove(item.key)}
                className={cn(
                  tile,
                  "justify-between shadow-[3px_4px_0_hsl(var(--brand-navy))] disabled:opacity-60",
                )}
              >
                <span className="flex min-w-0 flex-1 items-center self-stretch">
                  <FitLabel text={item.label} sizes={TILE_LABEL} />
                </span>
                <CrossIcon size={19} />
              </button>
            ),
          )}
          {add && !readOnly && (
            <button
              type="button"
              data-testid="la-tahriqha-phone-add"
              onClick={add.onAdd}
              disabled={busy}
              className="col-span-full box-border flex h-[clamp(48px,8.2dvh,64px)] items-center justify-center gap-2.5 rounded-[19px] border-[2.5px] border-dashed border-[hsl(var(--brand-navy))] bg-[#F5F2FD] font-play text-[21px] font-bold text-[hsl(var(--brand-navy))]"
            >
              <span aria-hidden>+</span>
              <span>{add.label}</span>
            </button>
          )}
        </div>
        <PointsStatus count={chosen.length} />
        {!readOnly && onLock && (
          <button
            type="button"
            data-testid="la-tahriqha-phone-lock"
            onClick={onLock}
            disabled={!canLock || busy}
            className="box-border h-[clamp(48px,9.7dvh,76px)] w-full flex-none rounded-[22px] border-[3px] border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] font-play text-[26px] font-bold text-[hsl(var(--brand-navy))] shadow-[5px_6px_0_hsl(var(--brand-navy))] transition-transform active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_2px_0_hsl(var(--brand-navy))] disabled:bg-brand-lavender disabled:opacity-70 disabled:shadow-none"
          >
            ثبّتوا الطبق
          </button>
        )}
      </main>
    </PhoneFrameBody>
  );
}

/** «القرار عند نورة، قولوا رايكم», with her character. */
export function LatDeciderLine({
  name,
  avatarKey,
  slot,
}: {
  name: string;
  avatarKey: string | undefined;
  slot: TeamSlot;
}) {
  return (
    <span
      data-testid="la-tahriqha-phone-decider"
      className="flex min-w-0 items-center gap-2"
    >
      <PlayerAvatar avatarKey={avatarKey} slot={slot} size={36} />
      <bdi className="min-w-0">{`${personPhrase("decision", name)}، قولوا رايكم`}</bdi>
    </span>
  );
}

/**
 * Locked in: «ثبّتوا طبقكم» over the other team's character while it is still
 * writing, and the team's own dish at the foot.
 */
export function LatPhoneWait({
  otherSlot,
  line,
  chosen,
}: {
  otherSlot: TeamSlot;
  line: ReactNode;
  chosen: readonly LatChosen[];
}) {
  return (
    <PhoneFrameBody tone="lavender">
      <main
        data-testid="la-tahriqha-phone-wait"
        className="box-border flex min-h-0 flex-1 flex-col px-[18px] pb-[min(4.4dvh,34px)] pt-[min(2.6dvh,20px)]"
      >
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-[min(1.54dvh,12px)] text-center">
          <span className="block h-[min(16.7dvh,130px)] w-[120px]">
            <TeamMascot slot={otherSlot} className="size-full" />
          </span>
          <h1 className="m-0 font-play text-[30px] font-bold leading-[44px]">
            ثبّتوا طبقكم
          </h1>
          <span className="text-[20px] leading-[31px] text-brand-slate">
            {line}
          </span>
        </div>
        <strong className="mb-[min(1.3dvh,10px)] text-[19px] leading-7">
          طبقكم
        </strong>
        <ul
          data-testid="la-tahriqha-phone-own-dish"
          className="m-0 flex list-none flex-wrap gap-2 p-0"
        >
          {chosen.map((item) => (
            <li
              key={item.key}
              className="rounded-[13px] border-[2.5px] border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] px-4 text-[20px] font-bold leading-10"
            >
              <BidiText>{item.label}</BidiText>
            </li>
          ))}
        </ul>
      </main>
    </PhoneFrameBody>
  );
}

/** «انحرق طبقكم!»: the pick that burnt it, and what it cost. */
export function LatPhoneBurn({
  pick,
  correctCount,
  nav,
}: {
  pick: string;
  correctCount: number;
  nav?: ReactNode;
}) {
  return (
    <PhoneFrameBody>
      <main
        data-testid="la-tahriqha-phone-burn"
        className="box-border flex min-h-0 flex-1 flex-col items-center justify-center gap-[min(2.3dvh,18px)] px-[18px] pb-[min(4.4dvh,34px)] pt-[min(2.6dvh,20px)] text-center"
      >
        <BurntPot size={190} className="h-[min(190px,24dvh)] w-auto" />
        <strong
          className={cn(
            "inline-block whitespace-nowrap rounded-2xl border-[3.5px] border-[hsl(var(--brand-navy))] bg-[#FF7B6B] px-[26px] pb-[min(1dvh,8px)] pt-0.5 font-play text-[36px] font-bold leading-[56px] shadow-[4px_5px_0_hsl(var(--brand-navy))]",
            stageStyles.stamp,
          )}
          style={{ transform: "rotate(-4deg)" }}
        >
          انحرق طبقكم!
        </strong>
        <span className="mt-[min(1.3dvh,10px)] text-[22px] leading-[35px]">
          «<BidiText>{pick}</BidiText>» مو من الخمسة
          <br />
          <span className="text-brand-slate">
            {correctCount > 0
              ? `${correctCount} صح، بس الغلطة تحرق الطبق كله`
              : "والغلطة تحرق الطبق كله"}
          </span>
        </span>
        {nav}
      </main>
    </PhoneFrameBody>
  );
}

/** Eight cards on the captain's phone: tap to put one in, tap again to take it out. */
export function LatPhoneCards({
  top,
  cards,
  chosen,
  onToggle,
  maxReached,
  busy,
  readOnly,
  onLock,
  canLock,
  count,
}: {
  top: ReactNode;
  cards: ReadonlyArray<{ localId: string; label: string }>;
  chosen: ReadonlySet<string>;
  onToggle?: (localId: string) => void;
  maxReached: boolean;
  busy: boolean;
  readOnly: boolean;
  onLock?: () => void;
  canLock?: boolean;
  count: number;
}) {
  return (
    <PhoneFrameBody>
      {top}
      <main
        data-testid={readOnly ? "la-tahriqha-phone-mate" : "la-tahriqha-phone-cards"}
        className="box-border flex min-h-0 flex-1 flex-col justify-between gap-[min(1.3dvh,10px)] px-[18px] pb-[min(3.3dvh,26px)] pt-[min(1.8dvh,14px)]"
      >
        <ul
          aria-label="المكونات"
          data-testid="la-tahriqha-cards"
          className="m-0 grid min-h-0 list-none grid-cols-2 gap-[min(1.2dvh,9px)] p-0"
        >
          {cards.map((card) => {
            const on = chosen.has(card.localId);
            const className = cn(
              "box-border flex h-[clamp(40px,7.4dvh,58px)] w-full items-center justify-center rounded-2xl border-[2.5px] border-[hsl(var(--brand-navy))] px-2 text-center font-question text-[18px] font-bold leading-6 text-[hsl(var(--brand-navy))]",
              on
                ? "bg-[hsl(var(--brand-gold))] shadow-[3px_4px_0_hsl(var(--brand-navy))]"
                : "bg-white",
            );
            return (
              <li key={card.localId}>
                {readOnly || !onToggle ? (
                  <div
                    className={className}
                    data-testid={`la-tahriqha-card-${card.localId}`}
                    data-chosen={String(on)}
                  >
                    <FitLabel text={card.label} sizes={CARD_LABEL} />
                  </div>
                ) : (
                  <button
                    type="button"
                    aria-pressed={on}
                    data-testid={`la-tahriqha-card-${card.localId}`}
                    data-chosen={String(on)}
                    disabled={busy || (!on && maxReached)}
                    onClick={() => onToggle(card.localId)}
                    className={cn(className, "disabled:opacity-60")}
                  >
                    <FitLabel text={card.label} sizes={CARD_LABEL} />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
        <PointsStatus count={count} />
        {!readOnly && onLock && (
          <button
            type="button"
            data-testid="la-tahriqha-phone-lock"
            onClick={onLock}
            disabled={!canLock || busy}
            className="box-border h-[clamp(48px,8.5dvh,68px)] w-full flex-none rounded-[22px] border-[3px] border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] font-play text-[26px] font-bold text-[hsl(var(--brand-navy))] shadow-[5px_6px_0_hsl(var(--brand-navy))] disabled:bg-brand-lavender disabled:opacity-70 disabled:shadow-none"
          >
            ثبّتوا الطبق
          </button>
        )}
      </main>
    </PhoneFrameBody>
  );
}

/** The way on at a phone's foot: a button for the navigator, a line for the rest. */
export function LatPhoneNav({
  nav,
}: {
  nav:
    | { kind: "button"; label: string; onClick: () => void; busy: boolean }
    | { kind: "line"; text: string; slot: TeamSlot; avatarKey?: string };
}) {
  return nav.kind === "button" ? (
    <button
      type="button"
      data-testid="la-tahriqha-phone-next"
      disabled={nav.busy}
      onClick={nav.onClick}
      className="mt-auto box-border flex h-[clamp(56px,9.5dvh,72px)] w-full flex-none items-center justify-center gap-3.5 rounded-full border-[3px] border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] font-play text-[25px] font-bold text-[hsl(var(--brand-navy))] shadow-[5px_6px_0_hsl(var(--brand-navy))] disabled:opacity-60"
    >
      {nav.label}
    </button>
  ) : (
    <span
      data-testid="la-tahriqha-phone-navigator"
      className="mt-auto flex min-h-[clamp(48px,8dvh,64px)] flex-none items-center justify-center gap-2.5 text-[18px] font-medium text-brand-slate"
    >
      <PlayerAvatar avatarKey={nav.avatarKey} slot={nav.slot} size={36} />
      <bdi>{nav.text}</bdi>
    </span>
  );
}
