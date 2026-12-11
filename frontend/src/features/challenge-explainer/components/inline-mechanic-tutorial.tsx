"use client";

import { useEffect, useRef, useState } from "react";
import { AkwaanLoader } from "@/components/akwaan/akwaan-loader";
import { STATE_ACTION, StateCard } from "@/components/akwaan/state-card";
import { STICKER } from "@/components/akwaan/sticker";
import { cn } from "@/lib/utils";
import { ExplainerClosed } from "./explainer-closed";
import { GameScene } from "../game-scene";
import {
  MechanicTutorialRenderer,
  SUPPORTED_TUTORIAL_MECHANIC_KEYS,
} from "../tutorial-renderer";
import { usePublishedTutorial } from "../use-published-tutorial";

export function InlineMechanicTutorial({
  mechanicKey,
  worldId,
  worldName,
  occurrenceIndex,
  challengeName,
  description,
  launching,
  repeatEncounter,
  matchId,
}: {
  mechanicKey: string;
  worldId?: string;
  worldName?: string;
  occurrenceIndex?: number;
  challengeName: string;
  description?: string;
  launching?: boolean;
  repeatEncounter?: boolean;
  matchId?: string;
}) {
  const [replay, setReplay] = useState(false);
  const scoped = ["read-your-opponent", "closest", "bomb"].includes(
    mechanicKey,
  );
  const enabled =
    (!scoped || !!worldId) &&
    (mechanicKey === "moving-xo" ||
      SUPPORTED_TUTORIAL_MECHANIC_KEYS.some((k) => k === mechanicKey));
  const query = usePublishedTutorial(
    enabled ? mechanicKey : undefined,
    worldId,
  );
  const [seen, setSeen] = useState(false);
  const seenKey = matchId ? `explainer:${matchId}:${mechanicKey}` : undefined;
  const checkedKey = useRef<string>();
  const tutorial = query.data;
  const kind = mechanicKey === "read-your-opponent" ? "ryo" : mechanicKey;
  const matches =
    !!tutorial &&
    tutorial.mechanicKey === mechanicKey &&
    (tutorial.scenario.kind ?? "ryo") === kind &&
    (!scoped ||
      (!!worldId &&
        tutorial.source === "world" &&
        tutorial.worldId === worldId));

  useEffect(() => {
    if (
      !seenKey ||
      checkedKey.current === seenKey ||
      (!matches && mechanicKey !== "moving-xo") ||
      query.isLoading ||
      query.isError ||
      launching
    )
      return;
    checkedKey.current = seenKey;
    try {
      setSeen(window.sessionStorage.getItem(seenKey) === "1");
      window.sessionStorage.setItem(seenKey, "1");
    } catch {
      /* The board history still handles repeat encounters. */
    }
  }, [
    seenKey,
    matches,
    mechanicKey,
    query.isLoading,
    query.isError,
    launching,
  ]);

  if (launching) return null;

  // The room has seen this one: the screen keeps the challenge's own card and
  // the way back to the rules, rather than emptying out behind a stray button.
  if (enabled && (repeatEncounter || seen) && !replay)
    return (
      <ExplainerClosed
        challengeName={challengeName}
        {...(description ? { line: description } : {})}
        onReplay={() => setReplay(true)}
      />
    );

  if (!enabled && !scoped)
    return (
      <ExplainerClosed
        challengeName={challengeName}
        {...(description ? { line: description } : {})}
      />
    );

  if (enabled && query.isLoading)
    return <AkwaanLoader label="نجهّز المثال…" className="min-h-[260px]" />;

  if (query.isError)
    return (
      <StateCard
        role="status"
        size="page"
        title="ما قدرنا نحمّل المثال"
        line="تقدرون تبدون التحدي مباشرة أو تحاولون تحميل المثال مرة ثانية."
        actions={
          <button
            type="button"
            className={cn(STATE_ACTION.secondary, STICKER.small)}
            onClick={() => void query.refetch()}
          >
            حاول مرة ثانية
          </button>
        }
      />
    );

  const worldContext =
    worldId || worldName || occurrenceIndex !== undefined
      ? {
          ...(worldId ? { id: worldId } : {}),
          ...(worldName ? { name: worldName } : {}),
          ...(occurrenceIndex !== undefined ? { occurrenceIndex } : {}),
        }
      : undefined;

  if (mechanicKey === "moving-xo")
    return (
      <GameScene
        example={{
          kind: "moving-xo",
          ...(matches &&
          tutorial &&
          "prompt" in tutorial.scenario &&
          tutorial.scenario.prompt
            ? { prompt: tutorial.scenario.prompt }
            : {}),
        }}
        {...(worldContext ? { world: worldContext } : {})}
      />
    );

  // No published example for this World: the challenge still gets its card, and
  // the host is told why there is nothing to watch.
  if (!matches || !tutorial)
    return (
      <ExplainerClosed
        challengeName={challengeName}
        {...(description ? { line: description } : {})}
        note="ما فيه مثال منشور لهالتحدي في هالعالم. تقدرون تبدون التحدي على طول."
      />
    );

  return (
    <MechanicTutorialRenderer
      scenario={tutorial.scenario}
      {...(worldContext ? { world: worldContext } : {})}
    />
  );
}
