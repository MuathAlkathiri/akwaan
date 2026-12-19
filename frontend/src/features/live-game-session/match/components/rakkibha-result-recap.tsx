import { getMediaUrl } from "@/lib/api/media-url";
import { teamIdentityOf } from "@/lib/team-identity";
import type { LiveSessionSnapshot } from "../../model";
import type { MatchChallengeResult } from "../types";
import { teamName } from "../presentation";
import { ChallengeResultCanvas, ResultQuiet } from "./challenge-result-canvas";
import { TickIcon } from "./stage/drawn-phone";
import { TeamDot } from "./stage/play-field";

type Selection = {
  content?: string;
  media: { type: string; url: string; altText?: string };
};
type Puzzle = {
  teamId: string;
  contentItemId: string;
  instruction: string;
  correctSelection: Selection;
  outcome: "solved" | "unfinished";
};

/** The finished «ركّبها»: each puzzle with its right piece, and who solved it. */
export function RakkibhaResultRecap({
  result,
  snapshot,
  sound,
}: {
  result: MatchChallengeResult;
  snapshot: LiveSessionSnapshot;
  sound?: boolean;
}) {
  const puzzles = Array.isArray(result.details.puzzles)
    ? (result.details.puzzles as Puzzle[])
    : [];
  const solved = Object.fromEntries(
    snapshot.teams.map((team) => [
      team.id,
      puzzles.filter(
        (puzzle) => puzzle.teamId === team.id && puzzle.outcome === "solved",
      ).length,
    ]),
  );
  return (
    <ChallengeResultCanvas
      result={result}
      snapshot={snapshot}
      testId="rakkibha-terminal-summary"
      listTitle="القطع الصحيحة"
      totals={solved}
      unit="ألغاز محلولة"
      {...(sound === undefined ? {} : { sound })}
      rows={puzzles.map((puzzle) => {
        const piece = puzzle.correctSelection;
        const url =
          piece.media.type === "image" ? getMediaUrl(piece.media.url) : undefined;
        const done = puzzle.outcome === "solved";
        return {
          key: `${puzzle.teamId}:${puzzle.contentItemId}`,
          testId: "rakkibha-result-item",
          main: (
            <span className="flex min-w-0 items-center gap-3">
              {url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={url}
                  alt={piece.media.altText ?? "القطعة"}
                  className="h-11 w-auto max-w-[84px] flex-none object-contain"
                />
              )}
              <span className="min-w-0 truncate">
                {piece.content ?? puzzle.instruction}
              </span>
            </span>
          ),
          sub: (
            <bdi className="block truncate">
              {teamName(snapshot, puzzle.teamId)}
            </bdi>
          ),
          end: (
            <span className="flex flex-none items-center gap-2">
              {done ? <TickIcon size={30} /> : <ResultQuiet>خلص الوقت</ResultQuiet>}
              <TeamDot
                slot={teamIdentityOf(puzzle.teamId, snapshot.teams).slot}
                size={20}
              />
            </span>
          ),
        };
      })}
    />
  );
}
