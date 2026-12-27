/**
 * The one place "اقرأ خصمك" turns its canonical decision into player-facing copy.
 *
 * The runtime, the protocol, the payload and the scoring all speak in `trust` and
 * `steal` — those never change and are never shown to a player. What a player
 * reads is one plain question about a person, «جواب خالد بيطلع صح؟», and its two
 * answers: `steal` is «إيه» and `trust` is «لا».
 *
 * A right read takes the question's one point; a wrong one leaves it to the team
 * that answered.
 *
 * Every RYO surface — the phone's buttons, the confrontation, the result recap,
 * the explainers — reads its wording from here, so the pair can never drift into
 * two different vocabularies on two screens, and no component hand-maps a raw
 * `trust`/`steal` to Arabic on its own.
 */
export type RyoDecision = "trust" | "steal";

export interface RyoDecisionCopy {
  /** The button. */
  title: string;
  /** What the choice means and wins, where there is room to explain it. */
  description: string;
  /** The choice as a sentence, where the question is not beside it. */
  revealLabel: string;
}

export const RYO_DECISION_PRESENTATION: Record<RyoDecision, RyoDecisionCopy> = {
  trust: {
    title: "لا",
    description: "ما بيطلع صح. قريتوهم صح؟ النقطة لكم.",
    revealLabel: "لا، ما بيطلع صح",
  },
  steal: {
    title: "إيه",
    description: "بيطلع صح. قريتوهم صح؟ النقطة لكم.",
    revealLabel: "إيه، بيطلع صح",
  },
};

/** The player-facing copy for a canonical decision, or undefined if unknown. */
export function ryoDecisionCopy(
  decision: string | undefined | null,
): RyoDecisionCopy | undefined {
  return decision === "trust" || decision === "steal"
    ? RYO_DECISION_PRESENTATION[decision]
    : undefined;
}

/** The short reveal label for a decision, falling back to the raw value's dash. */
export function ryoDecisionRevealLabel(decision: string | undefined | null): string {
  return ryoDecisionCopy(decision)?.revealLabel ?? "—";
}
