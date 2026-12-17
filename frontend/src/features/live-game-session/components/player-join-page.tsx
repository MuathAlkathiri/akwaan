"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useIsMutating, useMutation, useQuery } from "@tanstack/react-query";
import { CheckCircle2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { teamIdentity, TEAM_SLOT_ORDER } from "@/lib/team-identity";
import { extractJoinCode } from "@/lib/share";
import { cn } from "@/lib/utils";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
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
import {
  PLAYER_CHARACTER_KEYS,
  PLAYER_CHARACTERS,
  PlayerCharacterIcon,
} from "./player-characters";

/** The server's code for a character someone else took while we were choosing. */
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

const formSchema = z.object({
  displayName: z
    .string()
    .trim()
    .max(40)
    .regex(DISPLAY_NAME_PATTERN, "استخدم الحروف والأرقام فقط"),
  requestedTeamId: z.string().optional(),
  avatarKey: z.string().optional(),
});

type JoinForm = z.infer<typeof formSchema>;

/**
 * How often a phone still on the form re-reads the room. The socket only admits
 * people who have joined, so nothing can be pushed here. The server's limit on
 * this read is sized for a full room on one Wi-Fi at this pace.
 */
const ROOM_POLL_MS = 2_000;
/** After a failed read: ease off rather than hammer a server that said no. */
const ROOM_POLL_AFTER_ERROR_MS = 10_000;

export function PlayerJoinPage({ joinCode }: { joinCode: string }) {
  const [participant, setParticipant] = useState<ParticipantCredential>();
  /** Set when a character we were holding was taken by somebody else first. */
  const [characterTakenFromUs, setCharacterTakenFromUs] = useState(false);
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
  const form = useForm<JoinForm>({
    resolver: zodResolver(formSchema),
    defaultValues: { displayName: "", requestedTeamId: undefined },
  });
  const join = useMutation({
    mutationKey: joinKey,
    mutationFn: (values: JoinForm) => {
      const selectedTeam = metadata.data?.teams.find(
        (team) => team.id === values.requestedTeamId,
      );
      const teamOnlyJoin =
        metadata.data?.mode.key === "bomb" &&
        metadata.data.assignmentPolicy === "explicit";
      return joinLiveSession(joinCode, {
        requestedTeamId: values.requestedTeamId,
        avatarKey: values.avatarKey,
        displayName: teamOnlyJoin
          ? (selectedTeam?.name ?? "لاعب")
          : values.displayName,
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
      // Two people scanning in the same second is the normal case in a living
      // room, not an edge case: whoever lands second is told, shown the room as
      // it now stands, and given a free character to tap.
      if (errorCode(error) === "AVATAR_TAKEN") {
        form.setValue("avatarKey", undefined);
        void metadata.refetch();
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
  const chosenCharacter = form.watch("avatarKey");

  // One is picked for the player the moment the room answers, so the common
  // path is a name and a colour. Pre-picking also means the player sees who
  // they will be before they commit, which is the point of having characters.
  //
  // It waits for the room, and it moves off a character that is gone. Picking
  // before the room answered left the phone holding a taken character and
  // failing the join on a choice the player never made — the worst version of
  // this, because there is nothing for them to have done differently.
  //
  // Only a character they tapped themselves is worth an apology: every waiting
  // phone holds the same pre-pick, so each join would otherwise tell all of
  // them they had lost something they never chose. And not mid-join, when the
  // one who took it may be this very phone.
  const characterChosenByPlayer = useRef(false);
  useEffect(() => {
    if (joining || !metadata.data || freeCharacters.length === 0) return;
    if (chosenCharacter && !taken.includes(chosenCharacter)) return;
    if (chosenCharacter && characterChosenByPlayer.current) {
      setCharacterTakenFromUs(true);
    }
    characterChosenByPlayer.current = false;
    form.setValue("avatarKey", freeCharacters[0]);
  }, [chosenCharacter, freeCharacters, form, joining, metadata.data, taken]);

  // The side is picked for them too, so a name is all a quick join needs: the
  // one with fewer players, or the first when they are level. It follows the
  // room until the player taps a side themselves, and never after that.
  const teamChosenByPlayer = useRef(false);
  const teams = metadata.data?.teams;
  useEffect(() => {
    if (!teams?.length || teamChosenByPlayer.current) return;
    const smallest = teams.reduce((best, team) =>
      (team.playerCount ?? 0) < (best.playerCount ?? 0) ? team : best,
    );
    form.setValue("requestedTeamId", smallest.id);
  }, [form, teams]);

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
      <div dir="rtl" className="mx-auto mt-10 max-w-md px-4">
        <Alert variant="destructive" role="alert">
          <AlertTitle className="font-black">الكود ما ضبط</AlertTitle>
          <AlertDescription>
            الكود غلط أو منتهي أو ما عاد يستقبل لاعبين. اطلب من المضيف كودًا
            جديدًا.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  const requiresTeam = metadata.data.assignmentPolicy === "explicit";
  const teamOnlyJoin = metadata.data.mode.key === "bomb" && requiresTeam;
  // A tie marks nothing: with the sides even there is no nudge to give, and
  // highlighting one would be an arbitrary push.
  const counted = metadata.data.teams.filter(
    (team) => team.playerCount !== undefined,
  );
  const fewest = Math.min(...counted.map((team) => team.playerCount ?? 0));
  const smallestTeamId =
    counted.length === metadata.data.teams.length &&
    counted.filter((team) => team.playerCount === fewest).length === 1
      ? counted.find((team) => team.playerCount === fewest)?.id
      : undefined;

  return (
    <div dir="rtl" className="mx-auto min-h-dvh max-w-md px-4 py-8">
      <div className="mb-5 text-center">
        <div className="relative mx-auto mb-3 h-10 w-28">
          <Image
            src="/brand/logo-header.svg"
            alt="أكوان"
            fill
            priority
            sizes="112px"
            className="object-contain"
          />
        </div>
      </div>

      <Card className="surface-card">
        <CardHeader className="pb-3 text-center">
          <CardTitle className="font-display text-h2 font-black text-brand-navy">
            اسمك طال عمرك
          </CardTitle>
          <p className="text-small text-brand-slate">
            اكتب اسمك واختر فريقك، وجوالك يتحدّث لحاله مع كل تحدي.
          </p>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form
              className="space-y-5"
              onSubmit={form.handleSubmit((values) => {
                if (requiresTeam && !values.requestedTeamId) {
                  form.setError("requestedTeamId", {
                    message: "اختر فريقك",
                  });
                  return;
                }
                if (!teamOnlyJoin && !values.displayName.trim()) {
                  form.setError("displayName", {
                    message: "اكتب اسمك مثل ما تحب يشوفونه",
                  });
                  return;
                }
                join.mutate(values);
              })}
            >
              {!teamOnlyJoin && (
                <FormField
                  control={form.control}
                  name="displayName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-black">اسمك</FormLabel>
                      <FormControl>
                        <Input
                          autoComplete="nickname"
                          inputMode="text"
                          maxLength={40}
                          className="h-[52px] rounded-[14px] border-[3px] border-brand-navy bg-white text-body font-semibold"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}

              {!teamOnlyJoin && (
                <FormField
                  control={form.control}
                  name="avatarKey"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-black">
                        شخصيتك
                        <span className="ms-1 font-normal text-muted-foreground">
                          — اخترنا لك وحدة، بدّلها إذا ما عجبتك
                        </span>
                      </FormLabel>
                      <FormControl>
                        {/* All twelve at once rather than a carousel: a player
                            should see what is left at a glance, and scrolling
                            hides exactly the choice they came to make. Taken
                            ones stay visible and disabled — part of the fun is
                            seeing that someone is already the rocket, and
                            removing tiles would shift the grid under a thumb
                            mid-tap. */}
                        <div
                          role="radiogroup"
                          aria-label="شخصيتك"
                          className="grid grid-cols-4 gap-2"
                        >
                          {PLAYER_CHARACTER_KEYS.map((key) => {
                            const isTaken = taken.includes(key);
                            const selected = field.value === key;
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
                                onClick={() => {
                                  characterChosenByPlayer.current = true;
                                  setCharacterTakenFromUs(false);
                                  field.onChange(key);
                                }}
                                className={cn(
                                  "grid min-h-16 place-items-center rounded-2xl border-[3px] p-1.5 transition-colors duration-base ease-akwaan",
                                  selected
                                    ? "border-brand-navy bg-brand-gold shadow-[3px_4px_0_hsl(var(--brand-navy))]"
                                    : "border-brand-mist bg-white",
                                  isTaken && "cursor-not-allowed opacity-35",
                                )}
                              >
                                <PlayerCharacterIcon
                                  characterKey={key}
                                  size={38}
                                />
                              </button>
                            );
                          })}
                        </div>
                      </FormControl>
                      {(characterTakenFromUs ||
                        errorCode(join.error) === "AVATAR_TAKEN") && (
                        <p
                          role="alert"
                          className="text-small font-bold text-foreground"
                        >
                          أحد سبقك عليها، فاخترنا لك غيرها.
                        </p>
                      )}
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}

              {requiresTeam && (
                <FormField
                  control={form.control}
                  name="requestedTeamId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-black">وش فريقك؟</FormLabel>
                      <FormControl>
                        {/* Two big targets rather than a dropdown: on a phone,
                            picking a team is the whole interaction. */}
                        <RadioGroup
                          /* "" and not undefined: Radix reads undefined as an
                             uncontrolled group and warns the moment a team is
                             picked. */
                          value={field.value ?? ""}
                          onValueChange={field.onChange}
                          // A tap, not a change: tapping the side already
                          // picked is a choice too, and fires no change.
                          onClick={() => {
                            teamChosenByPlayer.current = true;
                          }}
                          // Radix's group is left-to-right unless told: it put
                          // the first team on the left and the radio before
                          // the name.
                          dir="rtl"
                          className="grid grid-cols-2 gap-3"
                        >
                          {metadata.data!.teams.map((team, index) => {
                            const identity = teamIdentity(
                              TEAM_SLOT_ORDER[index % TEAM_SLOT_ORDER.length],
                            );
                            const selected = field.value === team.id;
                            const count = team.playerCount;
                            // Picked for them, never forced: the teams even
                            // out on their own, and anyone who wants to be
                            // with their friends still can.
                            const isSmaller =
                              smallestTeamId === team.id &&
                              metadata.data!.teams.length > 1;
                            return (
                              // A plain label wrapping the radio, not FormLabel:
                              // shadcn's FormLabel points `htmlFor` at the form
                              // item, so clicking it focused the group instead of
                              // choosing the team.
                              <label
                                key={team.id}
                                data-team-option={team.id}
                                data-selected={selected ? "true" : "false"}
                                className={cn(
                                  // Neutral cards: the team is its dot and its
                                  // name. Picked is the gold outline.
                                  "flex min-h-16 cursor-pointer items-center gap-2 rounded-2xl border-[3px] border-brand-navy bg-white px-3 py-3 text-small font-bold text-brand-navy transition-colors duration-base ease-akwaan",
                                  selected &&
                                    "bg-brand-lavender shadow-[3px_4px_0_hsl(var(--brand-navy))] outline outline-[3px] outline-brand-gold",
                                )}
                              >
                                {/* The radio stays visible: it is the control,
                                    and it doubles as the team's colour marker,
                                    so selection never rests on colour alone. */}
                                <RadioGroupItem
                                  value={team.id}
                                  className="shrink-0 border-brand-navy"
                                />
                                <span className="min-w-0 flex-1 leading-heading">
                                  {/* The dot sits in the name's line, not in a
                                      column of its own: half a phone is too
                                      narrow for radio, dot and name side by
                                      side, and the badge below spilled out. */}
                                  <span className="block break-words">
                                    <span
                                      aria-hidden
                                      className={cn(
                                        "me-1.5 inline-block size-3 rounded-full border-2 border-brand-navy align-middle",
                                        identity.dot,
                                      )}
                                    />
                                    {team.name}
                                  </span>
                                  {count !== undefined && (
                                    <span className="mt-0.5 block text-small font-bold opacity-80">
                                      {count === 0
                                        ? "ما فيه أحد"
                                        : `${count} لاعبين`}
                                    </span>
                                  )}
                                  {/* Under the name, not beside it: on a phone
                                      the card is half the screen, and a badge
                                      in the same row squeezed the team's name
                                      into one letter per line. */}
                                  {isSmaller && (
                                    <span
                                      data-smaller-team="true"
                                      className="mt-1 inline-block rounded-full border-2 border-foreground bg-[hsl(var(--brand-gold))] px-2 py-0.5 text-small font-black text-foreground"
                                    >
                                      ناقصهم
                                    </span>
                                  )}
                                </span>
                              </label>
                            );
                          })}
                        </RadioGroup>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}

              {metadata.data.assignmentPolicy === "host-assigned" && (
                <p className="text-small text-muted-foreground">
                  المضيف يحدد فريقك بعد ما تدخل.
                </p>
              )}

              {/* The character clash has its own line beside the grid, where
                  the fix is. Showing "the game may be full" as well would send
                  the player looking for the host over something they can solve
                  with one tap. */}
              {join.error && errorCode(join.error) !== "AVATAR_TAKEN" && (
                <Alert variant="destructive" role="alert">
                  <AlertDescription className="font-bold">
                    ما قدرنا ندخلك. يمكن اللعبة امتلأت أو ما عادت متاحة.
                  </AlertDescription>
                </Alert>
              )}

              <Button
                type="submit"
                size="lg"
                className="h-auto min-h-[3.75rem] w-full rounded-full border-[3px] border-brand-navy bg-brand-gold font-display text-h3 font-extrabold text-brand-navy shadow-[5px_6px_0_hsl(var(--brand-navy))] hover:bg-brand-gold"
                disabled={join.isPending}
              >
                <CheckCircle2 className="size-5" aria-hidden />
                {join.isPending ? "ندخلك…" : "يلا ندخل"}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
