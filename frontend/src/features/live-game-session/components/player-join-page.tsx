"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  useIsMutating,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { teamIdentity, TEAM_SLOT_ORDER } from "@/lib/team-identity";
import { extractJoinCode, teamInLink } from "@/lib/share";
import { AkwaanLoader } from "@/components/akwaan/akwaan-loader";
import { LookStage } from "@/components/look/look-stage";
import {
  joinLiveSession,
  reconnectLiveParticipant,
  resolveJoinCode,
} from "../api/live-session-api";
import type { ParticipantCredential } from "../model";
import { askForMic, useMicPermission } from "../mic-permission";
import { askMicForCall, dropMic } from "../voice/call-mic";
import { participantCredentialStorage } from "../storage/participant-credential-storage";
import { PHONES_MAX_PLAYERS } from "../hooks/one-player-a-side";
import { InviteFriendsProvider } from "./invite-friends";
import { LiveSessionProvider } from "./live-session-provider";
import { nameProblem } from "../name-problem";
import { NextSessionFollower } from "./next-session-follower";
import { PlayerLobby } from "./player-lobby";
import { PLAYER_CHARACTER_KEYS } from "./player-characters";
import {
  JoinCodeScreen,
  JoinConnectionScreen,
  JoinStartedScreen,
  JoinNameStep,
  JoinTeamStep,
  type JoinTeamOption,
} from "./join-screens";

/** The server's code for why a join was refused. */
function errorCode(error: unknown): string | undefined {
  const response = (error as { response?: { data?: { code?: unknown } } })
    ?.response;
  return typeof response?.data?.code === "string"
    ? response.data.code
    : undefined;
}

/** A game on phones only closes its door as it begins. */
const ROOM_STARTED = "SESSION_STARTED";

/** The server read the code and it opens no room. Only these blame the code. */
const CODE_REFUSALS = new Set([
  "JOIN_ACCESS_UNAVAILABLE",
  "JOIN_ACCESS_NOT_FOUND",
  "JOIN_ACCESS_EXPIRED",
  "JOIN_ACCESS_REVOKED",
  "SESSION_NOT_JOINABLE",
  "SESSION_EXPIRED",
  "SESSION_NOT_FOUND",
  ROOM_STARTED,
]);

function codeIsRefused(error: unknown): boolean {
  return CODE_REFUSALS.has(errorCode(error) ?? "");
}

/** Spread out: after a restart every phone asks at the same moment. */
function growingWait(failures: number): number {
  return 1_000 * 2 ** failures * (0.5 + Math.random() / 2);
}

/**
 * The server said this seat is not the player's. Anything else (too many at
 * once, a server starting again, no signal) says nothing about the seat.
 */
function seatIsGone(error: unknown): boolean {
  const status = (error as { response?: { status?: number } })?.response
    ?.status;
  return (
    status !== undefined && status >= 400 && status < 500 && status !== 429
  );
}

/** What a refused join tells the player, in the room's words. */
function refusal(code: string | undefined, most?: number): string {
  if (code === "SESSION_FULL") {
    return most === PHONES_MAX_PLAYERS
      ? `الغرفة مليانة: ${PHONES_MAX_PLAYERS} لاعبين بالكثير`
      : "الغرفة مليانة: 12 لاعب بالكثير";
  }
  if (code === ROOM_STARTED) return "المباراة بدأت";
  if (code === "TEAM_FULL") return "هالفريق مليان، اختر الثاني";
  return "ما قدرنا ندخلك. جرّب مرة ثانية";
}

/**
 * How often a phone still on the form re-reads the room. The socket only admits
 * people who have joined, so nothing can be pushed here. The server's limit on
 * this read is sized for a full room on one Wi-Fi at this pace.
 */
const ROOM_POLL_MS = 2_000;
/** After a failed read: ease off rather than hammer a server that said no. */
const ROOM_POLL_AFTER_ERROR_MS = 10_000;

/**
 * A phone's way into a room (batch 3): your name and character, then your
 * team — a tap on a side is the join. A code that opens nothing gets a box to
 * type it again.
 *
 * A team's own QR (`teamMark`) already answers the second question: the first
 * screen says which team it is, and joins it. Once that team is full, or the
 * link names none of this room's, the team is asked for as usual. A player who
 * already has a seat here goes back to it, whatever the link says.
 */
export function PlayerJoinPage({
  joinCode,
  teamMark,
}: {
  joinCode: string;
  teamMark?: string;
}) {
  const [participant, setParticipant] = useState<ParticipantCredential>();
  /** Set when a character we were holding was taken by somebody else first. */
  const [characterTakenFromUs, setCharacterTakenFromUs] = useState(false);
  const [step, setStep] = useState<1 | 2>(1);
  /** The team the player changed the link's to. */
  const [changedTeamId, setChangedTeamId] = useState<string>();
  const [name, setName] = useState("");
  const [nameError, setNameError] = useState<string>();
  const [avatarKey, setAvatarKey] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const restoredCodeRef = useRef<string>();
  // Read before the join tap, so a phone that already allowed it is not asked.
  useMicPermission();
  const reconnect = useMutation({
    mutationFn: reconnectLiveParticipant,
    onSuccess: (value) => {
      // The server does not know this phone followed the host here.
      const next = participantCredentialStorage.get(joinCode)?.followed
        ? { ...value, followed: true as const }
        : value;
      participantCredentialStorage.set(joinCode, next);
      setParticipant(next);
    },
    retry: (failures, error) => failures < 4 && !seatIsGone(error),
    retryDelay: growingWait,
    onError: (error) => {
      if (seatIsGone(error)) participantCredentialStorage.remove(joinCode);
    },
  });
  const joinKey = ["live-game-session-join", joinCode, "join"];
  const joining = useIsMutating({ mutationKey: joinKey }) > 0;
  const queryClient = useQueryClient();
  const roomKey = ["live-game-session-join", joinCode];
  const metadata = useQuery({
    queryKey: roomKey,
    queryFn: () => resolveJoinCode(joinCode),
    // Until the room first opens. After that the next re-read is the retry.
    retry: (failures, error) =>
      failures < 3 &&
      !codeIsRefused(error) &&
      queryClient.getQueryData(roomKey) === undefined,
    retryDelay: growingWait,
    // A phone that knows it is offline must be told, not left waiting.
    networkMode: "always",
    refetchOnReconnect: true,
    // Only while the form is up. React Query skips the ticks of a hidden tab.
    refetchInterval: (query) => {
      if (participant || reconnect.isPending || joining) return false;
      // The code never opened a form, so there is nothing to keep current.
      if (!query.state.data) return false;
      return query.state.status === "error"
        ? ROOM_POLL_AFTER_ERROR_MS
        : ROOM_POLL_MS;
    },
    refetchIntervalInBackground: false,
  });
  const join = useMutation({
    mutationKey: joinKey,
    mutationFn: (teamId: string | undefined) => {
      const selectedTeam = metadata.data?.teams.find(
        (team) => team.id === teamId,
      );
      const teamOnlyJoin =
        metadata.data?.mode.key === "bomb" &&
        metadata.data.assignmentPolicy === "explicit";
      return joinLiveSession(joinCode, {
        requestedTeamId: teamId,
        avatarKey,
        displayName: teamOnlyJoin
          ? (selectedTeam?.name ?? "لاعب")
          : name.trim(),
        joinRequestId: crypto.randomUUID(),
        device: {
          label: "متصفح الجوال",
          platform:
            typeof navigator === "undefined" ? undefined : navigator.platform,
        },
      });
    },
    onSuccess: (value) => {
      participantCredentialStorage.set(joinCode, value);
      setParticipant(value);
    },
    onError: (error) => {
      const code = errorCode(error);
      dropMic();
      void metadata.refetch();
      // Two people scanning in the same second is the normal case in a living
      // room, not an edge case: whoever lands second goes back to the
      // characters, is told, and is already holding a free one (JoinTaken).
      if (code === "AVATAR_TAKEN") {
        setAvatarKey(undefined);
        setCharacterTakenFromUs(true);
        setNotice(undefined);
        setStep(1);
        return;
      }
      // Nothing was refused: somebody else sat down first, and from the third
      // player on a side is chosen.
      setNotice(
        code === "TEAM_SELECTION_REQUIRED"
          ? undefined
          : refusal(code, metadata.data?.maximumParticipantCount),
      );
      // The link's team was right a moment ago: now the player has to choose.
      if (code === "TEAM_FULL" || code === "TEAM_SELECTION_REQUIRED") {
        setStep(2);
      }
    },
  });

  // Memoised because the pre-pick effect below depends on them: a fresh array
  // each render would re-run it on every render.
  const taken = useMemo(
    () => metadata.data?.takenAvatarKeys ?? [],
    [metadata.data?.takenAvatarKeys],
  );
  const freeCharacters = useMemo(
    () => PLAYER_CHARACTER_KEYS.filter((key) => !taken.includes(key)),
    [taken],
  );

  // One is picked for the player the moment the room answers, so the common
  // path is a name and a tap. It waits for the room, and it moves off a
  // character that is gone. Only a character they tapped themselves is worth
  // an apology: every waiting phone holds the same pre-pick, so each join
  // would otherwise tell all of them they had lost something they never chose.
  // And not mid-join, when the one who took it may be this very phone.
  const characterChosenByPlayer = useRef(false);
  useEffect(() => {
    if (joining || !metadata.data || freeCharacters.length === 0) return;
    if (avatarKey && !taken.includes(avatarKey)) return;
    if (avatarKey && characterChosenByPlayer.current) {
      setCharacterTakenFromUs(true);
    }
    characterChosenByPlayer.current = false;
    setAvatarKey(freeCharacters[0]);
  }, [avatarKey, freeCharacters, joining, metadata.data, taken]);

  // The next game's credential is kept under this page's code: a refresh here
  // reconnects straight into the game the room moved on to.
  const followed = useCallback(
    (credential: ParticipantCredential) => {
      const next = { ...credential, followed: true as const };
      participantCredentialStorage.set(joinCode, next);
      setParticipant(next);
    },
    [joinCode],
  );

  useEffect(() => {
    if (restoredCodeRef.current === joinCode) return;
    restoredCodeRef.current = joinCode;
    const stored = participantCredentialStorage.get(joinCode);
    if (stored) {
      reconnect.mutate(stored.credential);
    }
  }, [joinCode, reconnect]);

  if (participant) {
    return (
      // Keyed by game: following the host into the next one swaps the whole
      // session — socket, snapshot, everything — rather than patching it.
      <LiveSessionProvider
        key={participant.sessionId}
        sessionId={participant.sessionId}
        participantCredential={participant.credential}
        initialSnapshot={participant.snapshot}
      >
        <NextSessionFollower
          credential={participant.credential}
          onFollowed={followed}
        />
        <InviteFriendsProvider
          {...(participant.followed
            ? {}
            : { joinCode: extractJoinCode(joinCode) })}
        >
          <PlayerLobby participantId={participant.participantId} />
        </InviteFriendsProvider>
      </LiveSessionProvider>
    );
  }
  if (metadata.isPending || reconnect.isPending) {
    return (
      <LookStage className="grid h-dvh place-items-center">
        <AkwaanLoader />
      </LookStage>
    );
  }
  // Not `metadata.error`: one failed re-read keeps the last room we saw, and
  // must not take the form away from someone typing their name.
  if (!metadata.data) {
    if (!codeIsRefused(metadata.error)) {
      return (
        <JoinConnectionScreen
          onAgain={() => {
            // Whoever already has a seat here goes back to it, as on a reload.
            const stored = participantCredentialStorage.get(joinCode);
            if (stored) reconnect.mutate(stored.credential);
            void metadata.refetch();
          }}
        />
      );
    }
    if (errorCode(metadata.error) === ROOM_STARTED) return <JoinStartedScreen />;
    return (
      <JoinCodeScreen
        // A fresh page for the new code: nothing of this one carries over.
        onCode={(code) =>
          window.location.assign(
            `/join/live-session/${encodeURIComponent(code)}`,
          )
        }
      />
    );
  }

  const room = metadata.data;
  // A game on phones types its answers: the mic is asked for where it is
  // pressed. On an iPhone asking opens the speech engine, and iOS 27 hears
  // nothing in the ones after the first.
  const typesAnswers = room.teams.some((team) => team.playerNames);
  const askMic = () => {
    if (room.voice) askMicForCall();
    else if (!typesAnswers) askForMic();
  };
  const requiresTeam = room.assignmentPolicy === "explicit";
  const teamOnlyJoin = room.mode.key === "bomb" && requiresTeam;
  const roomFull =
    room.maximumParticipantCount !== undefined &&
    room.playerCount !== undefined &&
    room.playerCount >= room.maximumParticipantCount;
  // A tie marks nothing: with the sides even there is no nudge to give, and
  // highlighting one would be an arbitrary push.
  const counted = room.teams.filter((team) => team.playerCount !== undefined);
  const fewest = Math.min(...counted.map((team) => team.playerCount ?? 0));
  const smallestTeamId =
    counted.length === room.teams.length &&
    room.teams.length > 1 &&
    counted.filter((team) => team.playerCount === fewest).length === 1
      ? counted.find((team) => team.playerCount === fewest)?.id
      : undefined;
  const teamOptions: JoinTeamOption[] = room.teams.map((team, index) => ({
    id: team.id,
    name: team.name,
    slot: teamIdentity(TEAM_SLOT_ORDER[index % TEAM_SLOT_ORDER.length]).slot,
    avatarKeys: team.avatarKeys ?? [],
    playerNames: team.playerNames ?? [],
    short: smallestTeamId === team.id,
    full:
      room.teamCapacity !== undefined &&
      (team.playerCount ?? 0) >= room.teamCapacity,
  }));
  const fullNotice = roomFull
    ? refusal("SESSION_FULL", room.maximumParticipantCount)
    : undefined;

  // The team a team's own QR brought them to, or the one they changed it to.
  const linkedId = requiresTeam
    ? (changedTeamId ?? teamInLink(teamMark, room.teams)?.id)
    : undefined;
  const linked = teamOptions.find((team) => team.id === linkedId);
  const otherOpen = teamOptions.find(
    (team) => team.id !== linkedId && !team.full,
  );
  const joinsLinked = Boolean(linked && !linked.full && !roomFull);
  const linkedFull =
    linked?.full && otherOpen
      ? `${linked.name} مليان، تقدر تدخل مع ${otherOpen.name}`
      : undefined;

  if (step === 2 || teamOnlyJoin) {
    const teamNotice = fullNotice ?? notice;
    return (
      <JoinTeamStep
        name={teamOnlyJoin ? "" : name.trim()}
        character={avatarKey}
        teams={teamOptions}
        busy={join.isPending || roomFull}
        {...(teamNotice ? { notice: teamNotice } : {})}
        onTeam={(teamId) => {
          setNotice(undefined);
          // Back at the first screen (a taken character), it is still theirs.
          if (linked) setChangedTeamId(teamId);
          askMic();
          join.mutate(teamId);
        }}
        onBack={() => {
          setNotice(undefined);
          setStep(1);
        }}
      />
    );
  }

  const nameNotice = fullNotice ?? linkedFull ?? notice;
  return (
    <JoinNameStep
      name={name}
      onName={(value) => {
        setName(value);
        setNameError(undefined);
        setNotice(undefined);
      }}
      {...(nameError ? { nameError } : {})}
      character={avatarKey}
      taken={taken}
      onCharacter={(key) => {
        characterChosenByPlayer.current = true;
        setCharacterTakenFromUs(false);
        setAvatarKey(key);
      }}
      characterLost={characterTakenFromUs}
      {...(nameNotice ? { notice: nameNotice } : {})}
      {...(linked && joinsLinked
        ? {
            team: linked,
            ...(otherOpen
              ? {
                  onChangeTeam: () => {
                    setNotice(undefined);
                    setChangedTeamId(otherOpen.id);
                  },
                }
              : {}),
          }
        : {})}
      onlyStep={!requiresTeam}
      nextLabel={requiresTeam && !joinsLinked ? "التالي" : "ادخل"}
      busy={join.isPending || roomFull}
      onNext={() => {
        const problem = nameProblem(name);
        if (problem) {
          setNameError(problem);
          return;
        }
        setNotice(undefined);
        setCharacterTakenFromUs(false);
        if (requiresTeam && !joinsLinked) {
          setStep(2);
        } else {
          askMic();
          join.mutate(linked?.id);
        }
      }}
    />
  );
}
