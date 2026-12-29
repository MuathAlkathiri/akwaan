import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { trialPackById } from "@/features/solo-trial/packs";
import { readResultCode } from "@/features/solo-trial/result-link";
import { resultMetadata } from "@/features/solo-trial/trial-metadata";
import { TrialPage } from "@/features/solo-trial/trial-page";

interface Props {
  params: Promise<{ packId: string; result: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { packId, result: code } = await params;
  const pack = trialPackById(packId);
  const result = pack && readResultCode(pack, code);
  return result ? resultMetadata(pack, result) : {};
}

/**
 * Where a shared result leads: the same trial, for whoever wants to beat it.
 * The result itself is only in the preview the link shows elsewhere. A code
 * that names no result still opens the trial.
 */
export default async function SharedResult({ params }: Props) {
  const { packId, result } = await params;
  const pack = trialPackById(packId);
  if (!pack) notFound();
  if (!readResultCode(pack, result)) redirect(`/try/${pack.id}`);
  return <TrialPage pack={pack} />;
}
