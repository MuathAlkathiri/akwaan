"use client";

import { useMemo, useRef, useState } from "react";
import { LookButton } from "@/components/look/look-button";
import { changeOccurrenceScopes } from "@/features/match-setup/api/unified-match.api";
import { useScopeAvailability } from "@/features/match-setup/api/setup-content-check";
import { SCOPES_PER_OCCURRENCE } from "@/features/match-setup/state/match-setup-draft";
import { WorldPlanet } from "@/features/worlds/components/home/world-planet";
import { WorldScopeOverlay } from "@/features/worlds/components/world-scope-overlay";
import {
  usePlayableScopes,
  usePlayableWorlds,
} from "@/features/worlds/hooks/use-player-catalog";
import type { PlayableWorld } from "@/features/worlds/types";
import { isSelectableScope } from "@/features/worlds/utils/scopes";
import { cn } from "@/lib/utils";
import { useLiveSession } from "../hooks/live-session-context";
import { usePhonesOnly } from "../hooks/use-phones-only";
import { localizeMatchError } from "../match/errors/match-errors";
import type { LiveSessionMatchSnapshot } from "../match/types";
import styles from "./room-scopes.module.css";

/** Sent by the server only while this screen may change the Scopes. */
const CHANGE_SCOPES = "match:change-scopes";

type Occurrence = LiveSessionMatchSnapshot["unified"]["occurrences"][number];

/**
 * «عوالمكم ونطاقاتها»: the Match's three Worlds under the two sides. Their
 * Scopes were drawn when each World was picked; here the host sees them and
 * changes them until the room begins (owner, 2026-12-25).
 */
export function RoomScopes() {
  const { snapshot, watchOnly } = useLiveSession();
  const occurrences = snapshot?.match?.unified.occurrences ?? [];
  const worlds = usePlayableWorlds().data;
  const phonesOnly = usePhonesOnly();
  // What an account has used up; a mini match and a copy have none to ask about.
  const availability = useScopeAvailability(
    phonesOnly || watchOnly
      ? []
      : occurrences.map((occurrence) => occurrence.worldId),
  );
  if (!occurrences.length) return null;

  const canChange = watchOnly
    ? false
    : phonesOnly
      ? phonesOnly.isHost && snapshot!.status === "waiting"
      : snapshot!.match!.availableActions.includes(CHANGE_SCOPES);
  return (
    <section
      aria-labelledby="room-scopes-title"
      data-testid="room-scopes"
      className={styles.row}
    >
      <h2 id="room-scopes-title">
        {occurrences.length === 1 ? "عالمكم ونطاقاته" : "عوالمكم ونطاقاتها"}
      </h2>
      <ul className={cn(occurrences.length === 1 && "!grid-cols-1")}>
        {occurrences.map((occurrence) => (
          <RoomWorld
            key={occurrence.occurrenceIndex}
            occurrence={occurrence}
            world={worlds?.find((world) => world.id === occurrence.worldId)}
            spentScopeIds={
              availability.data?.get(occurrence.worldId)?.spentScopeIds
            }
            canChange={canChange}
          />
        ))}
      </ul>
    </section>
  );
}

function RoomWorld({
  occurrence,
  world,
  spentScopeIds,
  canChange,
}: {
  occurrence: Occurrence;
  world: PlayableWorld | undefined;
  spentScopeIds: string[] | undefined;
  canChange: boolean;
}) {
  const [open, setOpen] = useState(false);
  const { selectedScopeIds } = occurrence;
  const query = usePlayableScopes(occurrence.worldId);
  // One already in the Match stays in sight even if it has been used up since.
  const hidden = useMemo(
    () =>
      new Set(
        (spentScopeIds ?? []).filter((id) => !selectedScopeIds.includes(id)),
      ),
    [spentScopeIds, selectedScopeIds],
  );
  const all = (query.data ?? []).filter(isSelectableScope);
  const others = all.filter(
    (scope) => !selectedScopeIds.includes(scope.id) && !hidden.has(scope.id),
  );
  const save = useScopeChange(occurrence);
  const names = occurrence.selectedScopes.map((scope) => scope.name).join("، ");

  return (
    <li data-testid="room-world">
      <WorldPlanet world={world ?? { slug: "" }} className={styles.planet} />
      <div>
        <h3>{occurrence.worldName}</h3>
        <p title={names}>{names}</p>
      </div>
      {canChange &&
        query.isSuccess &&
        world &&
        (others.length ? (
          <LookButton
            aria-label={`غيّر نطاقات ${occurrence.worldName}`}
            className={styles.change}
            onClick={() => setOpen(true)}
          >
            غيّر
          </LookButton>
        ) : (
          <span className={styles.note}>
            {all.length <= SCOPES_PER_OCCURRENCE
              ? "كلها داخلة"
              : "ما بقى غيرها"}
          </span>
        ))}
      {open && world && (
        <WorldScopeOverlay
          world={world}
          initialScopeIds={selectedScopeIds}
          hiddenScopeIds={hidden}
          backLabel="رجوع للغرفة"
          onConfirm={save}
          onClosed={() => setOpen(false)}
        />
      )}
    </li>
  );
}

/** Saves a World's new four, or answers why the server would not. */
function useScopeChange({ occurrenceIndex, selectedScopeIds }: Occurrence) {
  const { snapshot, adoptSnapshot, resync, miniMatch } = useLiveSession();
  // One choice, one command: a send whose answer was lost is sent again as is.
  const command = useRef({ choice: "", id: "" });

  return async (scopeIds: string[]): Promise<string | undefined> => {
    if (scopeIds.every((id) => selectedScopeIds.includes(id))) return undefined;
    const choice = [...scopeIds].sort().join(",");
    if (command.current.choice !== choice)
      command.current = { choice, id: crypto.randomUUID() };
    try {
      if (snapshot!.screens === "phones") {
        await miniMatch?.changeScopes({
          commandId: command.current.id,
          selectedScopeIds: scopeIds,
        });
      } else {
        adoptSnapshot?.(
          await changeOccurrenceScopes({
            sessionId: snapshot!.sessionId,
            expectedMatchRevision: snapshot!.match!.revision,
            occurrenceIndex,
            selectedScopeIds: scopeIds,
            commandId: command.current.id,
          }),
        );
      }
      command.current = { choice: "", id: "" };
      return undefined;
    } catch (error) {
      // The room may have moved on meanwhile, so it is read again.
      resync?.();
      return localizeMatchError(error).message;
    }
  };
}
