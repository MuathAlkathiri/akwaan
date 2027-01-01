import type { Metadata } from "next";
import { BombPage } from "@/features/bomb/bomb-page";
import { bombMetadata, bombResultMetadata } from "@/features/bomb/metadata";
import { readBombResult } from "@/features/bomb/result-link";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ result: string }>;
}): Promise<Metadata> {
  const result = readBombResult((await params).result);
  return result ? bombResultMetadata(result) : bombMetadata("/bomb");
}

/**
 * Where a shared result leads: a bomb, for whoever pressed the picture. The
 * result itself is only in the preview the link shows elsewhere.
 */
export default function SharedBombResult() {
  return <BombPage />;
}
