import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ALL_TRIAL_PACKS, trialPackById } from "@/features/solo-trial/packs";
import { trialMetadata } from "@/features/solo-trial/trial-metadata";
import { TrialPage } from "@/features/solo-trial/trial-page";

interface Props {
  params: Promise<{ packId: string }>;
}

export const dynamicParams = false;

export function generateStaticParams() {
  return ALL_TRIAL_PACKS.map((pack) => ({ packId: pack.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const pack = trialPackById((await params).packId);
  return pack ? trialMetadata(pack) : {};
}

/** One pack by name, so a shared result opens the questions it was earned on. */
export default async function Trial({ params }: Props) {
  const pack = trialPackById((await params).packId);
  if (!pack) notFound();
  return <TrialPage pack={pack} />;
}
