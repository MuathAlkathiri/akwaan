"use client";

import { useParams, useSearchParams } from "next/navigation";
import { TEAM_PARAM } from "@/lib/share";
import { PlayerJoinPage } from "@/features/live-game-session/components/player-join-page";

export default function JoinLiveSessionPage() {
  const params = useParams();
  const teamMark = useSearchParams().get(TEAM_PARAM);
  const joinCode = Array.isArray(params.joinCode)
    ? params.joinCode[0]
    : params.joinCode;
  if (!joinCode) return null;
  return (
    <PlayerJoinPage
      joinCode={joinCode}
      {...(teamMark ? { teamMark } : {})}
    />
  );
}
