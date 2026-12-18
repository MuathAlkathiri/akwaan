"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useIsMutating, useMutation, useQuery } from "@tanstack/react-query";
import { teamIdentity, TEAM_SLOT_ORDER } from "@/lib/team-identity";
import { extractJoinCode } from "@/lib/share";
import { Skeleton } from "@/components/ui/skeleton";
import {
  joinLiveSession,
  reconnectLiveParticipant,
  resolveJoinCode,
} from "../api/live-session-api";
import type { ParticipantCredential } from "../model";
import { participantCredentialStorage } from "../storage/participant-credential-storage";
import { InviteFriendsProvider } from "./invite-friends";
import { LiveSessionProvider } from "./live-session-provider";
import { NextSessionFollower } from "./next-session-follower";
import { PlayerLobby } from "./player-lobby";
import { PLAYER_CHARACTER_KEYS } from "./player-characters";
import {
  JoinCodeScreen,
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

/**
 * A human display name, Unicode-aware, matching the server's own rule.
 *
 * `\p{M}` is the fix: Arabic diacritics are *combining marks*, not letters, so a
 * letters-and-numbers pattern rejected "مُعاذ" while accepting "معاذ". It stays a
 * whitelist rather than free text — format characters are still excluded, which
 * is what keeps bidi overrides out of a name every phone in the room renders.
 */
const DISPLAY_NAME_PATTERN = /^[\p{L}\p{M}\p{N} _-]*$/u;

/** Why the name cannot go on, or nothing when it can. */
function nameProblem(name: string): string | undefined {
  const trimmed = name.trim();
  if (!trimmed) return "اكتب اسمك مثل ما تحب يشوفونه";
  if (!DISPLAY_NAME_PATTERN.test(trimmed)) return "استخدم الحروف والأرقام فقط";
  return undefined;
}

/** What a refused join tells the player, in the room's words. */
function refusal(code: string | undefined): string {
  if (code === "SESSION_FULL") return "الغرفة مليانة: 12 لاعب بالكثير";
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
 */
export function PlayerJoinPage({ joinCode }: { joinCode: string }) {
  const [participant, setParticipant] = useState<ParticipantCredential>();
  /** Set when a character we were holding was taken by somebody else first. */
  const [characterTakenFromUs, setCharacterTakenFromUs] = useState(false);
  const [step, setStep] = useState<1 | 2>(1);
  const [name, setName] = useState("");
  const [nameError, setNameError] = useState<string>();
  const [avatarKey, setAvatarKey] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const restoredCodeRef = useRef<string>();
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
    onError: () => participantCredentialStorage.remove(joinCode),
  });
  const joinKey = ["live-game-session-join", joinCode, "join"];
  const joining = useIsMutating({ mutationKey: joinKey }) > 0;
  const metadata = useQuery({
    queryKey: ["live-game-session-join", joinCode],
    queryFn: () => resolveJoinCode(joinCode),
    retry: false,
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
      setNotice(refusal(code));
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
  if (metadata.isLoading || reconnect.isPending) {
    return (
      <div dir="rtl" className="mx-auto max-w-md space-y-4 px-4 py-10">
        <Skeleton className="h-16 w-full rounded-[var(--radius)]" />
        <Skeleton className="h-72 w-full rounded-[var(--radius)]" />
      </div>
    );
  }
  // Not `metadata.error`: one failed re-read keeps the last room we saw, and
  // must not take the form away from someone typing their name.
  if (!metadata.data) {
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
    short: smallestTeamId === team.id,
    full:
      room.teamCapacity !== undefined &&
      (team.playerCount ?? 0) >= room.teamCapacity,
  }));
  const fullNotice = roomFull ? refusal("SESSION_FULL") : undefined;

  if (step === 2 || teamOnlyJoin) {
    const teamNotice = notice ?? fullNotice;
    return (
      <JoinTeamStep
        name={teamOnlyJoin ? "" : name.trim()}
        character={avatarKey}
        teams={teamOptions}
        busy={join.isPending || roomFull}
        {...(teamNotice ? { notice: teamNotice } : {})}
        onTeam={(teamId) => {
          setNotice(undefined);
          join.mutate(teamId);
        }}
        onBack={() => {
          setNotice(undefined);
          setStep(1);
        }}
      />
    );
  }

  const nameNotice = fullNotice ?? (!requiresTeam ? notice : undefined);
  return (
    <JoinNameStep
      name={name}
      onName={(value) => {
        setName(value);
        setNameError(undefined);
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
      nextLabel={requiresTeam ? "التالي" : "ادخل"}
      busy={join.isPending || roomFull}
      onNext={() => {
        const problem = nameProblem(name);
        if (problem) {
          setNameError(problem);
          return;
        }
        if (requiresTeam) {
          setNotice(undefined);
          setCharacterTakenFromUs(false);
          setStep(2);
        } else {
          join.mutate(undefined);
        }
      }}
    />
  );
}
