"use client";

import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import look from "@/components/look/look.module.css";
import { teamIdentityOf, type TeamSlot } from "@/lib/team-identity";
import { UnderlinedWord } from "../match/components/key-word-title";
import { UnderlinedTitle } from "../match/components/underlined-title";
import { runtimeScopeName } from "../match/components/scope-tab";
import {
  useMobileParticipantId,
  useMobileSurface,
} from "../match/components/mobile-gameplay-shell";
import { DrawnPhone } from "../match/components/stage/drawn-phone";
import {
  FieldTurnStatus,
  NavigatorCta,
  type FieldTeam,
} from "../match/components/stage/play-field";
import { RingTimer } from "../match/components/stage/ring-timer";
import {
  usePlaySound,
  type PlaySoundName,
} from "../match/components/stage/play-sound";
import { useStageRayColor } from "../match/components/stage/stage-context";
import {
  challengeCountWindow,
  countStartOnDevice,
  type CountStep,
} from "../match/components/stage/challenge-count";
import {
  ChallengePhoneCount,
  ChallengeTvCount,
} from "../match/components/stage/challenge-count-screens";
import { useInteractionDeadline } from "../hooks/use-interaction-deadline";
import { useLiveSession } from "../hooks/live-session-context";
import { useLiveSessionClock } from "../hooks/live-session-clock-context";
import type { GameplayRuntimeSnapshot } from "../model";
import type { MatchActor } from "../match/types";
import {
  LA_TAHRIQHA_ADVANCE_COMMAND,
  LA_TAHRIQHA_CHALLENGE_NAME,
  LA_TAHRIQHA_DESELECT_COMMAND,
  LA_TAHRIQHA_FLIP_STAGGER_MS,
  LA_TAHRIQHA_HOLD_MS,
  LA_TAHRIQHA_LOCK_COMMAND,
  LA_TAHRIQHA_OUTSIDE_GAP_MS,
  LA_TAHRIQHA_QUESTION,
  laTahriqhaQuestion,
  LA_TAHRIQHA_REFUSALS,
  LA_TAHRIQHA_SELECT_COMMAND,
  laTahriqhaAddLabel,
  laTahriqhaPickLabel,
  laTahriqhaRevealSlots,
  readLaTahriqhaView,
  searchLaTahriqhaPantry,
  type LaTahriqhaPantryEntry,
  type LaTahriqhaTeamDishResult,
  type LaTahriqhaView,
} from "../match/la-tahriqha.presentation";
import { navigatorName, readNavigator } from "./closest-view-model";
import { RyoPhoneAfter, RyoPhoneWaiting } from "./ryo-phone-screen";
import {
  CardBoard,
  DishCover,
  DishPicture,
  HiddenSlots,
  LaTahriqhaTvScreen,
  PointsLegend,
  RevealSlots,
} from "./la-tahriqha-tv-screen";
import {
  LatDeciderLine,
  LatPhoneBurn,
  LatPhoneCards,
  LatPhoneNav,
  LatPhonePick,
  LatPhoneReady,
  LatPhoneTop,
  LatPhoneWait,
  useVisibleViewport,
  type LatChosen,
} from "./la-tahriqha-phone-screen";
import { personPhrase } from "../match/person-phrases";
import { StandingPhone } from "./travel-call-tv-screen";

/** The longest the suggestion list grows; the screen shows what fits. */
const SUGGESTION_LIMIT = 6;
/** Below this visible height the pick screen draws its short layout. */
const SHORT_VIEWPORT = 500;

/**
 * «لا تحرقها»'s sounds on the room's screen: a `cell` for each true
 * ingredient as it turns over (a match when a team wrote it, a miss when
 * nobody did), `burn` when a pick outside the dish burnt a team's dish, and
 * `bell` for a full dish — plus the count before the first dish. Only a
 * reveal this screen saw arrive is heard. Phones never sound.
 */
function useLaTahriqhaTvSounds(input: {
  enabled: boolean;
  view: LaTahriqhaView;
}): { onCountStep: (step: CountStep) => void; fresh: boolean } {
  const play = usePlaySound();
  const { enabled, view } = input;
  const sound = useCallback(
    (name: PlaySoundName, i?: number) => {
      if (enabled) play(name, i);
    },
    [enabled, play],
  );
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(
    () => () => {
      for (const timer of timers.current) clearTimeout(timer);
    },
    [],
  );
  const previous = useRef<string | undefined>(undefined);
  const [fresh, setFresh] = useState(false);
  const key = `${view.dishIndex}:${view.phase}`;
  useEffect(() => {
    const before = previous.current;
    previous.current = key;
    if (view.phase !== "revealed" || !view.reveal) {
      setFresh(false);
      return;
    }
    if (before === undefined || before === key) return;
    // The reveal arrived on this screen: turn it over, with its sounds.
    setFresh(true);
    const { slots, outside } = laTahriqhaRevealSlots(view);
    slots.forEach((slot, index) => {
      timers.current.push(
        setTimeout(
          () => sound("cell", (slot.teamIds.length ? 0 : 1) * 8 + (index % 8)),
          index * LA_TAHRIQHA_FLIP_STAGGER_MS,
        ),
      );
    });
    const after =
      slots.length * LA_TAHRIQHA_FLIP_STAGGER_MS + LA_TAHRIQHA_OUTSIDE_GAP_MS;
    if (outside.length) {
      timers.current.push(setTimeout(() => sound("burn"), after));
    }
    if (view.reveal.teams.some((team) => team.perfect)) {
      timers.current.push(
        setTimeout(() => sound("bell"), after + (outside.length ? 1400 : 0)),
      );
    }
  }, [key, view, sound]);
  const onCountStep = useCallback(
    (step: CountStep) => sound("count", step),
    [sound],
  );
  return { onCountStep, fresh };
}

/**
 * «لا تحرقها» — both teams cook the same dish at once; each team's قائد
 * الطبق puts three to five ingredients in it from their phone.
 *
 * Typed (the switch on): the room's screen shows the dish's name over a
 * covered dish and one hidden slot per true ingredient; the captain types
 * and picks from the pantry. Cards (production today): the same frame, with
 * the dish's eight cards on the screen and on the captain's phone.
 *
 * The server already decided what each surface may know: the room's screen
 * and the other team get no team's picks and no dish photo before the reveal,
 * so this panel draws what it is handed and withholds nothing itself.
 */
export function LaTahriqhaGameplayPanel({
  runtime,
  actor,
}: {
  runtime: GameplayRuntimeSnapshot;
  actor?: MatchActor;
}) {
  const { snapshot, gameplayCommand, connection, snapshotReceivedAtMs } =
    useLiveSession();
  const nowMs = useLiveSessionClock();
  const mobile = useMobileSurface();
  const participantId = useMobileParticipantId();
  const rayColor = useStageRayColor();
  const phone = actor ? actor === "participant" : mobile;
  const view = useMemo(
    () => readLaTahriqhaView(runtime.modeState),
    [runtime.modeState],
  );
  const typed = view.inputMode === "typed";
  const connected = connection === "connected";
  const can = (action: string) =>
    runtime.availableActions.includes(`mode:${action}`);
  const remainingMs = useInteractionDeadline(
    view.deadlineAt,
    view.phase === "completed" || view.phase === "preparing",
  );
  const seconds =
    remainingMs !== undefined ? Math.max(0, Math.ceil(remainingMs / 1000)) : 0;
  const dishMs = view.dishSeconds * 1000;
  const timer =
    view.phase === "selecting" && remainingMs !== undefined
      ? { seconds, fraction: Math.min(1, remainingMs / dishMs) }
      : undefined;

  // ── Phone-local state ────────────────────────────────────────────────────
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const [refusal, setRefusal] = useState<{
    label: string;
    message: string;
    id: number;
  }>();
  /**
   * Presentational only: closes the window in which a second tap could send
   * a second command for the same change. The server's next snapshot — which
   * changes `ownSelected` — is what releases it.
   */
  const [pending, setPending] = useState<string>();
  const inputRef = useRef<HTMLInputElement>(null);
  const ownLocked = view.actorTeamId
    ? view.teamStatus[view.actorTeamId]?.locked === true
    : false;
  const guardKey = `${view.phase}:${view.dishIndex}:${view.ownSelected.join(",")}:${String(ownLocked)}`;
  const [guardedAt, setGuardedAt] = useState(guardKey);
  if (guardedAt !== guardKey) {
    setGuardedAt(guardKey);
    if (pending) setPending(undefined);
  }
  const dishKey = `${view.dishIndex}:${view.phase}`;
  const [seenDish, setSeenDish] = useState(dishKey);
  if (seenDish !== dishKey) {
    setSeenDish(dishKey);
    setQuery("");
    setRefusal(undefined);
  }
  const viewport = useVisibleViewport();
  const { onCountStep, fresh } = useLaTahriqhaTvSounds({
    enabled: !phone,
    view,
  });

  const send = (
    commandType: string,
    payload: Record<string, string | number | boolean | null> = {},
    onRefused?: (code: string, message?: string) => void,
  ) =>
    gameplayCommand(
      "gameplay-command",
      { roundId: runtime.activeRound?.id, commandType, payload },
      onRefused
        ? {
            onOutcome: (outcome) => {
              if (outcome.status === "rejected") {
                onRefused(outcome.code, outcome.message);
              } else if (outcome.status !== "accepted") {
                setPending(undefined);
              }
            },
          }
        : undefined,
    );

  // ── Shared reads ─────────────────────────────────────────────────────────
  const allTeams = snapshot?.teams ?? [];
  const teamName = (teamId?: string | null) =>
    allTeams.find((team) => team.id === teamId)?.name ?? "الفريق";
  const slotOf = (teamId?: string | null): TeamSlot =>
    teamIdentityOf(teamId ?? undefined, allTeams).slot;
  const person = (id?: string | null) =>
    id ? snapshot?.participants.find((entry) => entry.id === id) : undefined;
  const stageTeamIds = (
    view.teamIds.length === 2
      ? view.teamIds
      : allTeams.slice(0, 2).map((team) => team.id)
  ).slice(0, 2);
  const scope = runtimeScopeName(runtime);
  const isLast = view.dishNumber >= view.dishCount;
  const nextLabel = isLast ? "شوفوا النتيجة" : `الطبق ${view.dishNumber + 1}`;
  const navigator = readNavigator(
    (runtime as { navigator?: unknown }).navigator,
  );
  const navigatorPerson = person(navigator?.participantId);
  const navName = navigator
    ? navigatorName(navigator, {
        teamName: teamName(navigator.teamId),
        displayName: navigatorPerson?.displayName,
      })
    : undefined;
  const canAdvance =
    view.phase === "revealed" && connected && can(LA_TAHRIQHA_ADVANCE_COMMAND);
  const advance = () => {
    if (pending) return;
    setPending("advance");
    send(LA_TAHRIQHA_ADVANCE_COMMAND);
  };
  const labelOf = (key: string): string =>
    view.pantry.find((entry) => entry.key === key)?.label ??
    view.dish?.ingredients.find((card) => card.localId === key)?.label ??
    key;
  const teamResult = (teamId?: string | null) =>
    view.reveal?.teams.find((team) => team.teamId === teamId);
  const firstWrong = (team: LaTahriqhaTeamDishResult) =>
    team.wrongIds[0] ? laTahriqhaPickLabel(view, team, team.wrongIds[0]) : "";

  // ── The count before the first dish ──────────────────────────────────────
  const serverAnchorMs = snapshot ? Date.parse(snapshot.serverTimestamp) : NaN;
  const serverNowMs = Number.isFinite(serverAnchorMs)
    ? serverAnchorMs + Math.max(0, nowMs - (snapshotReceivedAtMs ?? nowMs))
    : undefined;
  const countWindow =
    view.dishIndex === 0 &&
    view.phase === "selecting" &&
    serverNowMs !== undefined
      ? challengeCountWindow({ visibleFrom: view.visibleFrom, serverNowMs })
      : undefined;
  if (countWindow) {
    const startAt = countStartOnDevice(
      countWindow,
      serverAnchorMs,
      snapshotReceivedAtMs,
    );
    return phone ? (
      <ChallengePhoneCount
        title={LA_TAHRIQHA_CHALLENGE_NAME}
        startAt={startAt}
        testId="la-tahriqha-phone-count"
      />
    ) : stageTeamIds.length === 2 ? (
      <ChallengeTvCount
        title={LA_TAHRIQHA_CHALLENGE_NAME}
        testId="la-tahriqha-tv-count"
        teams={stageTeamIds.map((id) => ({ id, slot: slotOf(id) }))}
        startAt={startAt}
        rayColor={rayColor}
        onStep={onCountStep}
      />
    ) : null;
  }

  // ── The phone ────────────────────────────────────────────────────────────
  if (phone) {
    const ownTeamId =
      view.actorTeamId ?? person(participantId)?.teamId ?? undefined;
    const ownSlot = slotOf(ownTeamId);
    const dish = view.dish;
    if (view.phase === "revealed" && view.reveal) {
      const own = teamResult(ownTeamId);
      const nav =
        canAdvance
          ? {
              kind: "button" as const,
              label: nextLabel,
              onClick: advance,
              busy: pending === "advance",
            }
          : navName && navigator
            ? {
                kind: "line" as const,
                text: personPhrase("moving", navName),
                slot: slotOf(navigator.teamId),
                ...(navigatorPerson?.avatarKey
                  ? { avatarKey: navigatorPerson.avatarKey }
                  : {}),
              }
            : undefined;
      if (own?.burned) {
        return (
          <LatPhoneBurn
            pick={firstWrong(own)}
            correctCount={own.correctIds.length}
            {...(nav ? { nav: <LatPhoneNav nav={nav} /> } : {})}
          />
        );
      }
      const delta = own?.points ?? 0;
      return (
        <RyoPhoneAfter
          slot={ownSlot}
          delta={delta}
          title={
            !own
              ? (dish?.dishName ?? LA_TAHRIQHA_CHALLENGE_NAME)
              : own.understaffed
                ? own.selected.length
                  ? `كتبتوا ${own.selected.length} بس`
                  : "ما كتبتوا شي"
                : own.perfect
                  ? "جبتوا الطبق كامل!"
                  : `${own.correctIds.length} صح`
          }
          line={
            !own
              ? ""
              : own.understaffed
                ? "الطبق يبي 3 مكونات على الأقل"
                : own.perfect
                  ? "5 من 5، و7 نقاط"
                  : `${own.correctIds.length} من 5، وكل اللي كتبتوه صح`
          }
          nav={nav ?? { kind: "none" }}
        />
      );
    }
    if (view.phase !== "selecting" || !dish || !ownTeamId) {
      return (
        <RyoPhoneWaiting testId="la-tahriqha-phone-waiting">
          عيونكم على الشاشة
        </RyoPhoneWaiting>
      );
    }
    const chosen: LatChosen[] = view.ownSelected.map((key) => ({
      key,
      label: labelOf(key),
    }));
    const otherTeamId = stageTeamIds.find((id) => id !== ownTeamId);
    if (ownLocked) {
      const otherLocked = otherTeamId
        ? view.teamStatus[otherTeamId]?.locked === true
        : true;
      return (
        <LatPhoneWait
          otherSlot={slotOf(otherTeamId)}
          line={
            otherLocked ? (
              "ننتظر الكشف"
            ) : (
              <bdi>{`باقي ${teamName(otherTeamId)} ${typed ? "يكتبون" : "يختارون"}`}</bdi>
            )
          }
          chosen={chosen}
        />
      );
    }
    const captainId = view.captainParticipantIds[ownTeamId];
    const captain = person(captainId);
    const canChoose =
      view.isDishCaptain && connected && can(LA_TAHRIQHA_SELECT_COMMAND);
    const canLock =
      canChoose &&
      view.ownSelected.length >= view.minSelection &&
      can(LA_TAHRIQHA_LOCK_COMMAND);
    const lock = () => {
      if (!canLock || pending) return;
      setPending("lock");
      send(LA_TAHRIQHA_LOCK_COMMAND);
    };
    const line = canChoose ? (
      `اكتب من ${view.minSelection} إلى ${view.maxSelection} مكونات`
    ) : (
      <LatDeciderLine
        name={captain?.displayName ?? "قائد الطبق"}
        avatarKey={captain?.avatarKey}
        slot={ownSlot}
      />
    );

    if (!typed) {
      // Cards: the eight cards, the captain taps, the teammates watch.
      const picked = new Set(view.ownSelected);
      const toggle = (localId: string) => {
        if (!canChoose || pending) return;
        const removing = picked.has(localId);
        if (!removing && view.ownSelected.length >= view.maxSelection) return;
        setPending(localId);
        send(
          removing ? LA_TAHRIQHA_DESELECT_COMMAND : LA_TAHRIQHA_SELECT_COMMAND,
          { ingredientId: localId },
          () => setPending(undefined),
        );
      };
      return (
        <LatPhoneCards
          top={
            <LatPhoneTop
              {...(timer ? { timer } : {})}
              dishName={dish.dishName}
              line={
                canChoose
                  ? `اختر من ${view.minSelection} إلى ${view.maxSelection} مكونات`
                  : line
              }
            />
          }
          cards={dish.ingredients}
          chosen={picked}
          {...(canChoose ? { onToggle: toggle, onLock: lock } : {})}
          maxReached={view.ownSelected.length >= view.maxSelection}
          busy={Boolean(pending)}
          readOnly={!canChoose}
          canLock={canLock}
          count={view.ownSelected.length}
        />
      );
    }

    if (!canChoose) {
      return (
        <LatPhoneReady
          top={
            <LatPhoneTop
              {...(timer ? { timer } : {})}
              dishName={dish.dishName}
              line={line}
            />
          }
          chosen={chosen}
          readOnly
        />
      );
    }

    // Typed, the captain.
    const full = view.ownSelected.length >= view.maxSelection;
    const editing = (focused || chosen.length === 0) && !full;
    const pick = (entry: LaTahriqhaPantryEntry) => {
      if (pending || full) return;
      if (view.ownSelected.includes(entry.key)) return;
      setQuery("");
      // A staple is refused before it travels: the server publishes the list
      // and refuses it the same way, with the same words.
      if (view.stapleKeys.includes(entry.key)) {
        setRefusal({
          label: entry.label,
          message: LA_TAHRIQHA_REFUSALS.LA_TAHRIQHA_INGREDIENT_STAPLE!,
          id: Date.now(),
        });
        return;
      }
      setPending(entry.key);
      setRefusal(undefined);
      setQuery("");
      send(LA_TAHRIQHA_SELECT_COMMAND, { ingredientKey: entry.key }, (code, message) => {
        setPending(undefined);
        const copy =
          LA_TAHRIQHA_REFUSALS[code] !== undefined
            ? message && /[\u0600-\u06FF]/.test(message)
              ? message
              : LA_TAHRIQHA_REFUSALS[code]
            : undefined;
        if (copy) {
          setRefusal({ label: entry.label, message: copy, id: Date.now() });
        }
      });
      if (view.ownSelected.length + 1 >= view.maxSelection) {
        inputRef.current?.blur();
      }
    };
    const remove = (key: string) => {
      if (pending) return;
      setPending(key);
      send(LA_TAHRIQHA_DESELECT_COMMAND, { ingredientKey: key }, () =>
        setPending(undefined),
      );
    };
    if (!editing) {
      return (
        <LatPhoneReady
          top={
            <LatPhoneTop
              {...(timer ? { timer } : {})}
              dishName={dish.dishName}
              line={line}
            />
          }
          chosen={chosen}
          onRemove={remove}
          {...(!full
            ? {
                add: {
                  label: laTahriqhaAddLabel(chosen.length),
                  onAdd: () => {
                    setFocused(true);
                    // Focus in the same tap, so the phone raises its keyboard.
                    requestAnimationFrame(() => inputRef.current?.focus());
                  },
                },
              }
            : {})}
          onLock={lock}
          canLock={canLock}
          busy={Boolean(pending)}
        />
      );
    }
    const exclude = new Set(view.ownSelected);
    const suggestions = searchLaTahriqhaPantry(view.pantry, query, exclude).slice(
      0,
      SUGGESTION_LIMIT,
    );
    // The keyboard is up when the visible part of the page is well short of
    // the page itself; a short screen draws the short layout either way.
    const keyboardUp =
      focused && viewport.height < viewport.layoutHeight - 80;
    const compact = viewport.height < SHORT_VIEWPORT;
    const screen = (
      <LatPhonePick
        top={
          <LatPhoneTop
            {...(timer ? { timer } : {})}
            dishName={dish.dishName}
            line={line}
            compact={compact}
          />
        }
        chosen={chosen}
        max={view.maxSelection}
        query={query}
        onQuery={(value) => {
          setQuery(value);
          setRefusal(undefined);
        }}
        inputRef={inputRef}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onSubmit={() => {
          const first = suggestions[0];
          if (first) pick(first);
          else inputRef.current?.blur();
        }}
        onRemove={remove}
        suggestions={suggestions}
        onPick={pick}
        {...(refusal ? { refusal } : {})}
        disabled={!connected}
        compact={compact}
      />
    );
    if (!keyboardUp) return screen;
    // The on-screen keyboard covers the page's foot and the browser scrolls
    // the page under it: hold the pick screen to exactly what is visible, so
    // the box, the chosen and the suggestions stay in sight.
    return (
      <div
        data-testid="la-tahriqha-phone-keyboard"
        className="fixed inset-x-0 z-50 flex flex-col bg-[var(--look-cream)]"
        style={{ top: viewport.offsetTop, height: viewport.height }}
      >
        {screen}
      </div>
    );
  }

  // ── The room's screen ────────────────────────────────────────────────────
  if (stageTeamIds.length !== 2) return null;
  if (view.phase === "preparing" || view.phase === "completed" || !view.dish) {
    return null;
  }
  const dish = view.dish;
  const tilt = (index: number) => (index === 0 ? 4 : -4);
  const fieldTeam = (
    teamId: string,
    index: number,
    status: FieldTeam["status"],
    phoneProps: Pick<
      Parameters<typeof DrawnPhone>[0],
      "state" | "figure" | "chipTone"
    >,
    pose: "stand" | "cheer" | "sad" = "stand",
  ): FieldTeam => ({
    id: teamId,
    name: teamName(teamId),
    slot: slotOf(teamId),
    status,
    phone: (
      <StandingPhone slot={slotOf(teamId)} pose={pose}>
        <DrawnPhone
          slot={slotOf(teamId)}
          tilt={tilt(index)}
          {...phoneProps}
        />
      </StandingPhone>
    ),
  });

  if (view.phase === "revealed" && view.reveal) {
    const reveal = view.reveal;
    const { slots, outside } = laTahriqhaRevealSlots(view);
    const teams = stageTeamIds.map((teamId, index) => {
      const team = teamResult(teamId);
      if (!team) return fieldTeam(teamId, index, "ينتظرون", { state: "watching" });
      if (team.burned) {
        return fieldTeam(
          teamId,
          index,
          <bdi>{`${view.inputMode === "typed" ? "كتبوا" : "اختاروا"} «${firstWrong(team)}»`}</bdi>,
          { state: "burnt" },
          "sad",
        );
      }
      if (team.understaffed) {
        return fieldTeam(
          teamId,
          index,
          view.inputMode === "typed"
            ? team.selected.length
              ? `كتبوا ${team.selected.length} بس`
              : "ما كتبوا شي"
            : team.selected.length
              ? `اختاروا ${team.selected.length} بس`
              : "ما اختاروا شي",
          { state: "points", figure: "0", chipTone: "white" },
        );
      }
      return fieldTeam(
        teamId,
        index,
        `${team.correctIds.length} صح`,
        {
          state: "points",
          figure: `+${team.points}`,
          chipTone: team.perfect ? "gold" : "mint",
        },
        "cheer",
      );
    }) as [FieldTeam, FieldTeam];
    const perfect = stageTeamIds.find((id) => teamResult(id)?.perfect);
    const burned = stageTeamIds.filter((id) => teamResult(id)?.burned);
    const burnLine = (ids: readonly string[]) =>
      ids
        .map((id) => `«${firstWrong(teamResult(id)!)}»`)
        .join(" و") + " مو من الخمسة";
    const [first, second] = stageTeamIds.map((id) => teamResult(id));
    // What stands before the gold line, and what stands over it: a team's
    // name is never split.
    const [said, mark] = perfect
      ? [<bdi key="team">{teamName(perfect)}</bdi>, "الطبق كامل!"]
      : burned.length === 2
        ? ["انحرق", "الطبقين!"]
        : burned.length === 1
          ? [
              "انحرق طبق",
              <Fragment key="team">
                <bdi>{teamName(burned[0])}</bdi>!
              </Fragment>,
            ]
          : [undefined, <BidiText key="dish">{dish.dishName}</BidiText>];
    const subtitle = perfect
      ? "5 من 5، و7 نقاط"
      : burned.length
        ? burnLine(burned)
        : `${teamName(stageTeamIds[0])} ${first?.points ?? 0}، و${teamName(stageTeamIds[1])} ${second?.points ?? 0}`;
    return (
      <LaTahriqhaTvScreen
        testId={
          perfect
            ? "la-tahriqha-tv-full"
            : burned.length
              ? "la-tahriqha-tv-burn"
              : "la-tahriqha-tv-reveal"
        }
        {...(scope ? { scope } : {})}
        title={
          <span className={look.call}>
            {said}
            {perfect ? " جابوا " : said ? " " : null}
            <UnderlinedWord>{mark}</UnderlinedWord>
          </span>
        }
        titleSize="lg"
        subtitle={<BidiText>{subtitle}</BidiText>}
        end={
          <NavigatorCta
            label={nextLabel}
            {...(navName && navigator
              ? {
                  person: {
                    kind: "moving" as const,
                    name: navName,
                    avatarKey: navigatorPerson?.avatarKey,
                    slot: slotOf(navigator.teamId),
                  },
                }
              : {})}
            {...(can(LA_TAHRIQHA_ADVANCE_COMMAND)
              ? { onAdvance: advance, advancing: pending === "advance" }
              : {})}
          />
        }
        teams={teams}
        rayColor={rayColor}
        center={
          <>
            <DishPicture dishName={dish.dishName} compact={slots.length > 5} />
            <RevealSlots
              slots={slots}
              outside={outside}
              slotOf={(teamId) => slotOf(teamId)}
              animate={fresh}
            />
            <span className="sr-only" data-testid="la-tahriqha-reveal-totals">
              {stageTeamIds
                .map((id) => `${teamName(id)} ${reveal.totalsAfter[id] ?? 0}`)
                .join("، ")}
            </span>
          </>
        }
      />
    );
  }

  // A dish open for writing (typed) or choosing (cards).
  const teams = stageTeamIds.map((teamId, index) => {
    const status = view.teamStatus[teamId];
    if (status?.locked) {
      return fieldTeam(
        teamId,
        index,
        `ثبّتوا ${status.committedCount ?? 0} مكونات`,
        { state: "watching" },
      );
    }
    const captain = person(view.captainParticipantIds[teamId]);
    return fieldTeam(
      teamId,
      index,
      captain ? (
        <FieldTurnStatus
          kind={typed ? "writing" : "choice"}
          name={captain.displayName}
          avatarKey={captain.avatarKey}
          slot={slotOf(teamId)}
        />
      ) : typed ? (
        "يكتبون..."
      ) : (
        "يختارون..."
      ),
      { state: typed ? "typing" : "answering" },
    );
  }) as [FieldTeam, FieldTeam];
  const slotCount = Number(runtime.modeState.slotCount ?? 5) || 5;
  return (
    <LaTahriqhaTvScreen
      testId={typed ? "la-tahriqha-tv-pick" : "la-tahriqha-tv-cards"}
      {...(scope ? { scope } : {})}
      title={
        <span data-testid="la-tahriqha-dish-name">
          <UnderlinedTitle text={dish.dishName} />
        </span>
      }
      subtitle={
        <span className="block pt-2 font-question">
          {typed ? laTahriqhaQuestion(slotCount) : LA_TAHRIQHA_QUESTION}
        </span>
      }
      {...(timer
        ? {
            end: (
              <RingTimer
                seconds={timer.seconds}
                fraction={timer.fraction}
                size="tv-sm"
              />
            ),
          }
        : {})}
      teams={teams}
      rayColor={rayColor}
      center={
        typed ? (
          <>
            <DishCover compact={slotCount > 6} />
            <HiddenSlots count={slotCount} />
            <PointsLegend />
          </>
        ) : (
          <>
            <CardBoard cards={dish.ingredients} />
            <PointsLegend />
          </>
        )
      }
    />
  );
}

export { LA_TAHRIQHA_HOLD_MS };
