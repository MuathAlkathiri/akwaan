"use client";

import { useRouter } from "next/navigation";
import { useReducer, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useMutation, useQuery } from "@tanstack/react-query";
import NotFound from "@/app/not-found";
import { AkwaanLoader } from "@/components/akwaan/akwaan-loader";
import { LookStage } from "@/components/look/look-stage";
import { JoinNameStep } from "@/features/live-game-session/components/join-screens";
import { PLAYER_CHARACTER_KEYS } from "@/features/live-game-session/components/player-characters";
import { localizeMatchError } from "@/features/live-game-session/match/errors/match-errors";
import { nameProblem } from "@/features/live-game-session/name-problem";
import {
  askMicForCall,
  dropMic,
} from "@/features/live-game-session/voice/call-mic";
import { participantCredentialStorage } from "@/features/live-game-session/storage/participant-credential-storage";
import {
  createDraft,
  matchSetupReducer,
} from "@/features/match-setup/state/match-setup-draft";
import {
  HomeWorlds,
  HomeWorldsHeading,
  WorldsLoading,
  useSignatures,
} from "@/features/worlds/components/home/home-worlds";
import styles from "@/features/worlds/components/home/worlds-home.module.css";
import { JourneyError } from "@/features/worlds/components/journey-error";
import { usePlayableWorlds } from "@/features/worlds/hooks/use-player-catalog";
import type { PlayableWorld } from "@/features/worlds/types";
import { playableWorlds } from "@/features/worlds/utils/featured-worlds";
import {
  drawMiniMatchScopes,
  getMiniMatchStatus,
  miniMatchPhoneId,
  openMiniMatch,
} from "./mini-match.api";

/**
 * «ضد خويك»: one World from the home page's own wheel, a name, and the real
 * waiting room. No account: this phone's credential is its seat.
 */
export function MiniMatchStart() {
  const status = useQuery({
    queryKey: ["mini-match"],
    queryFn: getMiniMatchStatus,
    retry: 2,
  });
  if (status.isLoading) {
    return (
      <LookStage className="grid min-h-[70dvh] place-items-center">
        <AkwaanLoader />
      </LookStage>
    );
  }
  if (!status.data) {
    return (
      <LookStage className="grid min-h-[70dvh] place-items-center">
        <JourneyError
          title="تعذر تحميل العوالم"
          description="تأكد من اتصالك وجرّب مرة ثانية."
          onRetry={() => void status.refetch()}
          retrying={status.isFetching}
        />
      </LookStage>
    );
  }
  if (!status.data.enabled) {
    // Switched off: the page is not there.
    return <NotFound />;
  }
  return (
    <ChooseWorld
      playable={status.data.worldSlugs}
      voice={status.data.voice === true}
    />
  );
}

function ChooseWorld({
  playable,
  voice,
}: {
  playable: readonly string[];
  voice: boolean;
}) {
  const query = usePlayableWorlds();
  const all = query.isSuccess ? playableWorlds(query.data) : [];
  // The wheel opens on its second World: the first one open here stands there.
  const open = all.filter((world) => playable.includes(world.slug));
  const rest = all.filter((world) => !playable.includes(world.slug));
  const worlds = [...rest.slice(0, 1), ...open, ...rest.slice(1)];
  const [signatures, onSignature] = useSignatures();
  const [draft, act] = useReducer(matchSetupReducer, 1, createDraft);
  const [naming, setNaming] = useState(false);

  const pickWorld = async (world: PlayableWorld) => {
    act({ type: "choose-world", occurrenceIndex: 0, worldId: world.id });
    try {
      act({
        type: "fill-scopes",
        worldId: world.id,
        scopeIds: await drawMiniMatchScopes(world.id),
      });
    } catch (cause) {
      act({
        type: "drop-world",
        worldId: world.id,
        message: localizeMatchError(cause).message,
      });
    }
  };

  return (
    <LookStage glow="transparent" className={styles.page}>
      <section
        id="worlds"
        aria-labelledby="worlds-title"
        className={styles.worlds}
      >
        <HomeWorldsHeading one />
        {query.isLoading ? (
          <WorldsLoading />
        ) : !worlds.length ? (
          <div className={styles.notice}>
            <JourneyError
              title="تعذر تحميل العوالم"
              description="تأكد من اتصالك وجرّب مرة ثانية."
              onRetry={() => void query.refetch()}
              retrying={query.isFetching}
            />
          </div>
        ) : (
          <HomeWorlds
            worlds={worlds}
            comingWorldIds={new Set(rest.map((world) => world.id))}
            signatures={signatures}
            onSignature={onSignature}
            draft={draft}
            restored
            covered={naming}
            submitting={false}
            onPick={(world) => void pickWorld(world)}
            onRemove={(occurrenceIndex) =>
              act({ type: "clear-occurrence", occurrenceIndex })
            }
            startLabel="العب ضد خويك"
            onStart={() => setNaming(true)}
          />
        )}
      </section>
      {naming &&
        // The whole phone, over the site's bar, as when a friend joins.
        createPortal(
          <div className="fixed inset-0 z-50">
            <NameStep
              voice={voice}
              worldId={draft.occurrences[0].worldId!}
              selectedScopeIds={draft.occurrences[0].selectedScopeIds}
            />
          </div>,
          document.body,
        )}
    </LookStage>
  );
}

function NameStep({
  voice,
  worldId,
  selectedScopeIds,
}: {
  voice: boolean;
  worldId: string;
  selectedScopeIds: string[];
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const [avatarKey, setAvatarKey] = useState<string>(PLAYER_CHARACTER_KEYS[0]);
  const requestId = useRef(crypto.randomUUID());
  const open = useMutation({
    mutationFn: async () => {
      const openWith = (scopeIds: string[]) =>
        openMiniMatch({
          phoneId: miniMatchPhoneId(),
          worldId,
          selectedScopeIds: scopeIds,
          displayName: name.trim(),
          avatarKey,
          requestId: requestId.current,
        });
      try {
        return await openWith(selectedScopeIds);
      } catch (cause) {
        if (localizeMatchError(cause).code !== "MATCH_SCOPE_CONTENT_SHORT")
          throw cause;
        // Its questions changed since the draw: nobody here chose the Scopes,
        // so they are drawn again rather than asked about.
        return openWith(await drawMiniMatchScopes(worldId));
      }
    },
    onSuccess: ({ joinCode, ...credential }) => {
      participantCredentialStorage.set(joinCode, credential);
      router.push(`/join/live-session/${joinCode}`);
    },
    onError: (cause) => {
      dropMic();
      setNotice(localizeMatchError(cause).message);
    },
  });
  return (
    <JoinNameStep
      onlyStep
      name={name}
      onName={(value) => {
        setName(value);
        setError(undefined);
        setNotice(undefined);
      }}
      {...(error ? { nameError: error } : {})}
      character={avatarKey}
      taken={[]}
      onCharacter={setAvatarKey}
      characterLost={false}
      {...(notice ? { notice } : {})}
      nextLabel="ادخل"
      // Still busy once the room is open: the page is on its way there.
      busy={open.isPending || open.isSuccess}
      onNext={() => {
        const problem = nameProblem(name);
        setError(problem);
        if (problem) return;
        if (voice) askMicForCall();
        open.mutate();
      }}
    />
  );
}
