"use client";

import { useParams, useSearchParams } from "next/navigation";
import { FarPage } from "@/features/live-game-session/far/far-page";

export default function FarFriendPage() {
  const { token } = useParams<{ token: string }>();
  const way = useSearchParams().get("way");
  return token ? (
    <FarPage
      token={token}
      {...(way === "screen" ? { way } : {})}
      plays={way === "play"}
    />
  ) : null;
}
