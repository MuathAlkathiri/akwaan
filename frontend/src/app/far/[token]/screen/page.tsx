"use client";

import { useParams } from "next/navigation";
import { FarScreen } from "@/features/live-game-session/far/far-screen";

export default function FarScreenPage() {
  const { token } = useParams<{ token: string }>();
  return token ? <FarScreen token={token} /> : null;
}
