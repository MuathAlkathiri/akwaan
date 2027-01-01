"use client";

import { useContext, useEffect, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { ScannableQr } from "@/components/akwaan/scannable-qr";
import { buildJoinInvite } from "@/lib/share";
import { getJoinAccess } from "../../api/live-session-api";
import { InviteCodeContext } from "../../components/invite-friends";
import { FarFriendButton } from "../../far/far-friend-button";

/**
 * The way in for whoever comes late, small at the end of the turn's row; a tap
 * makes it big. It shows the room's own code while the server still says it is open,
 * and never issues one: the waiting room does that.
 *
 * Only on screens with a corner to spare, and only for the host: the code is
 * the host's to read.
 */
export function BoardLateJoin({ sessionId }: { sessionId: string }) {
  const access = useQuery({
    queryKey: ["live-game-session", sessionId, "join-access"],
    queryFn: () => getJoinAccess(sessionId),
    staleTime: 5 * 60_000,
    retry: false,
  });
  // A long Match outlives its code; a dead QR would only send people nowhere.
  const expiresAt = access.data?.expiresAt;
  const [expired, setExpired] = useState(false);
  useEffect(() => {
    if (!expiresAt) return;
    const left = new Date(expiresAt).getTime() - Date.now();
    setExpired(left <= 0);
    // Past what a browser timer can count (24 days) it would fire at once.
    if (left <= 0 || left > 2 ** 31 - 1) return;
    const timer = window.setTimeout(() => setExpired(true), left);
    return () => window.clearTimeout(timer);
  }, [expiresAt]);
  const joinCode = access.data?.enabled ? access.data.joinCode : undefined;
  return (
    <LateJoinCorner {...(joinCode && !expired ? { joinCode } : {})}>
      <FarFriendButton sessionId={sessionId} corner />
    </LateJoinCorner>
  );
}

/** The same corner on a copy of the TV, which is given the code. */
export function CopyLateJoin() {
  const joinCode = useContext(InviteCodeContext);
  return joinCode ? <LateJoinCorner joinCode={joinCode} /> : null;
}

function LateJoinCorner({
  joinCode,
  children,
}: {
  joinCode?: string;
  children?: ReactNode;
}) {
  // The link carries this site's address, which only the browser knows.
  const [inBrowser, setInBrowser] = useState(false);
  useEffect(() => setInBrowser(true), []);
  if (!inBrowser) return null;
  return (
    <aside
      data-testid="board-late-join"
      aria-label="الانضمام"
      className="absolute end-6 top-[78px] z-10 hidden w-[88px] flex-col items-center gap-1.5 text-center lg:flex"
    >
      {joinCode && (
        <>
          <span className="grid size-[88px] place-items-center rounded-[16px] bg-white p-2">
            <ScannableQr
              value={buildJoinInvite(joinCode).url}
              fluid
              enlargedTitle="باقي أحد؟ امسحوا"
              className="rounded-none border-0 p-0 hover:shadow-none"
            />
          </span>
          <span className="text-[16px] font-bold leading-[22px] text-[color:var(--look-on-soft)]">
            باقي أحد؟
          </span>
        </>
      )}
      {children}
    </aside>
  );
}
