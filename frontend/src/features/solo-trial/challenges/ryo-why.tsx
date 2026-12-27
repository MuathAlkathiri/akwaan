import type { ReactNode } from "react";
import { signedPoint } from "@/features/live-game-session/match/components/stage/teams-stage";
import { RYO_DECISION_PRESENTATION } from "@/features/live-game-session/match/ryo-decision.presentation";
import { cn } from "@/lib/utils";
import type { RyoTurn } from "../pack";
import { scoreRyoTurn } from "../rules";

const quoted = (read: string) =>
  `«${RYO_DECISION_PRESENTATION[read === "steal" ? "steal" : "trust"].title}»`;

/** What each side did, and whose point it was: the answer first, then the read. */
export function ryoWhy(
  turn: RyoTurn,
  choice: string | null,
  opponentName: string,
): readonly [string, string] {
  const score = scoreRyoTurn(turn, choice);
  const point = score.player ? "النقطة لك." : "النقطة له.";
  if (turn.by === "player") {
    const said = `${opponentName} قال ${quoted(turn.opponentRead)}`;
    if (choice === null) return ["خلص وقتك.", `${said}، ${point}`];
    return [
      score.right ? "جوابك صح." : "جوابك غلط.",
      `${said} ${score.opponent ? "وقراك" : "وما قراك"}، ${point}`,
    ];
  }
  const right = turn.opponentOptionId === turn.question.correctOptionId;
  return [
    `جواب ${opponentName} ${right ? "صح" : "غلط"}.`,
    choice === null
      ? `خلص وقتك وما اخترت، ${point}`
      : `قلت ${quoted(choice)} ${score.player ? "وقريته" : "وما قريته"}، ${point}`,
  ];
}

function Points({
  who,
  value,
  testId,
}: {
  who: ReactNode;
  value: number;
  testId: string;
}) {
  return (
    <span className="flex min-w-0 items-center gap-2 text-[19px] font-bold">
      <span className="min-w-0 truncate">{who}</span>
      <strong
        data-testid={testId}
        className={cn(
          "min-w-[52px] rounded-xl px-2 text-center text-[22px] font-extrabold leading-[36px] [font-family:var(--look-number-font)]",
          value > 0 ? "bg-[var(--look-right)] text-white" : "bg-[var(--look-lavender-soft)]",
        )}
      >
        <bdi dir="ltr">{signedPoint(value)}</bdi>
      </strong>
    </span>
  );
}

/** Why a question was scored as it was. Every number is `scoreRyoTurn`'s. */
export function RyoWhy({
  turn,
  choice,
  opponentName,
}: {
  turn: RyoTurn;
  choice: string | null;
  opponentName: string;
}) {
  const got = scoreRyoTurn(turn, choice);
  return (
    <>
      <p
        data-testid="trial-why"
        className="m-0 max-w-[340px] text-[20px] font-bold leading-[33px]"
      >
        {ryoWhy(turn, choice, opponentName).map((sentence) => (
          <span key={sentence} className="block">
            {sentence}
          </span>
        ))}
      </p>
      <div className="flex w-full items-center justify-center gap-7 pt-1">
        <Points who="أنت" value={got.player} testId="trial-points-player" />
        <Points
          who={<bdi>{opponentName}</bdi>}
          value={got.opponent}
          testId="trial-points-opponent"
        />
      </div>
    </>
  );
}
