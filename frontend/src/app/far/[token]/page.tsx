"use client";

import { useParams } from "next/navigation";
import { FarPage } from "@/features/live-game-session/far/far-page";

export default function FarFriendPage() {
  const { token } = useParams<{ token: string }>();
  return token ? <FarPage token={token} /> : null;
}
