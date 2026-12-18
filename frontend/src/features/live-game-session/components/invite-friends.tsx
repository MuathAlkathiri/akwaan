"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { Share2 } from "lucide-react";
import { toast } from "sonner";
import { STICKER } from "@/components/akwaan/sticker";
import { buildJoinInvite, shareOrCopy } from "@/lib/share";
import { cn } from "@/lib/utils";
import { useLiveSession } from "../hooks/live-session-context";
import type { LiveSessionSnapshot } from "../model";

/** The code of the room this phone is in; absent means nobody can be invited. */
export const InviteCodeContext = createContext<string | undefined>(undefined);

/**
 * Whether a challenge is being played, or ever was, in this Match.
 *
 * Read from what the server already sends: the challenge in progress, and the
 * history of finished ones.
 */
function challengeHasStarted(snapshot?: LiveSessionSnapshot): boolean {
  const match = snapshot?.match;
  if (!match) return false;
  return Boolean(
    match.currentChallenge ||
      match.challengeResult ||
      match.challengeHistory?.length ||
      match.stage.key === "challenge" ||
      match.stage.key === "challenge_result" ||
      match.stage.key === "match_complete",
  );
}

/**
 * Says which room a phone may invite friends into, until its first challenge.
 *
 * It sits above the Match, so it sees every stage: a first challenge the host
 * stops goes back to a board that remembers nothing, and the button must still
 * not come back.
 */
export function InviteFriendsProvider({
  joinCode,
  children,
}: {
  /** Left out when this phone does not know the code of the room it is in. */
  joinCode?: string;
  children: React.ReactNode;
}) {
  const { snapshot } = useLiveSession();
  const started = challengeHasStarted(snapshot);
  const [closed, setClosed] = useState(started);
  useEffect(() => {
    if (started) setClosed(true);
  }, [started]);
  return (
    <InviteCodeContext.Provider
      value={started || closed ? undefined : joinCode}
    >
      {children}
    </InviteCodeContext.Provider>
  );
}

/** «ادعُ أصحابك»: sends the join link from the phone's own share sheet. */
export function InviteFriendsButton() {
  const joinCode = useContext(InviteCodeContext);
  if (!joinCode) return null;

  const invite = async () => {
    const outcome = await shareOrCopy(buildJoinInvite(joinCode));
    if (outcome === "copied") toast.success("نسخنا رابط الدعوة");
    else if (outcome === "failed") toast.error("ما قدرنا نشارك الرابط.");
  };

  return (
    <button
      type="button"
      data-testid="invite-friends"
      onClick={() => void invite()}
      className={cn(
        "inline-flex min-h-12 items-center gap-2 rounded-full bg-white px-6 text-body font-extrabold text-brand-navy transition-transform hover:-translate-y-0.5 motion-reduce:transform-none",
        STICKER.small,
      )}
    >
      <Share2 className="size-5" aria-hidden />
      ادعُ أصحابك
    </button>
  );
}
