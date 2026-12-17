import type { LiveSessionSnapshot } from "../../model";
import type { MatchChallengeResult } from "../types";
import { ChallengeWinnerBanner } from "./challenge-result-banner";
import { teamName } from "../presentation";
import { getMediaUrl } from "@/lib/api/media-url";
import {
  ResolutionReveal,
  ResolutionAnswerRow,
  ResolutionOutcome,
} from "./resolution-reveal";

type Selection = {
  content?: string;
  media: { type: string; url: string; altText?: string };
};
type Puzzle = {
  teamId: string;
  contentItemId: string;
  instruction: string;
  selections: Array<{ selected: Selection; correct: boolean }>;
  correctSelection: Selection;
  outcome: "solved" | "unfinished";
};

function SelectionView({ selection }: { selection: Selection }) {
  const url = getMediaUrl(selection.media.url);
  return (
    <div className="space-y-2">
      {selection.content && <p>{selection.content}</p>}
      {selection.media.type === "image" && url && (
        // Canonical media URL; no new optimization or enrichment pipeline.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={url}
          alt={selection.media.altText ?? "القطعة"}
          className="mx-auto max-h-48 max-w-full object-contain lg:max-h-24"
        />
      )}
      {selection.media.type === "audio" && url && (
        <audio controls preload="none" src={url} className="max-w-full" />
      )}
      {selection.media.type === "video" && url && (
        <video
          controls
          preload="none"
          src={url}
          className="max-h-48 max-w-full lg:max-h-24"
        />
      )}
    </div>
  );
}

export function RakkibhaResultRecap({
  result,
  snapshot,
}: {
  result: MatchChallengeResult;
  snapshot: LiveSessionSnapshot;
}) {
  const puzzles = Array.isArray(result.details.puzzles)
    ? (result.details.puzzles as Puzzle[])
    : [];
  return (
    <div className="space-y-4" data-testid="rakkibha-terminal-summary">
      <ChallengeWinnerBanner result={result} snapshot={snapshot} />
      {/* Side by side on the shared screen. Stacked full width, three puzzles
          with their pictures came to two and a half screens, and the room saw
          only the first. */}
      <div className="space-y-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-4 lg:space-y-0 xl:grid-cols-3">
        {puzzles.map((puzzle) => (
          <ResolutionReveal
            key={`${puzzle.teamId}:${puzzle.contentItemId}`}
            title={`${teamName(snapshot, puzzle.teamId)} — ${puzzle.instruction}`}
          >
            <ResolutionAnswerRow label="الاختيارات المرسلة">
              {puzzle.selections.length ? (
                // A team's attempts side by side on the shared screen, so a
                // puzzle with three tries is not three pictures tall.
                <div className="lg:flex lg:flex-wrap lg:items-start lg:gap-3">
                  {puzzle.selections.map((entry, index) => (
                    <div
                      key={index}
                      className="space-y-2 pb-3 lg:min-w-0 lg:flex-1"
                    >
                      <SelectionView selection={entry.selected} />
                      <ResolutionOutcome
                        tone={entry.correct ? "correct" : "wrong"}
                      >
                        {entry.correct ? "اختيار صحيح" : "اختيار غير صحيح"}
                      </ResolutionOutcome>
                    </div>
                  ))}
                </div>
              ) : (
                "ما تم إرسال إجابة"
              )}
            </ResolutionAnswerRow>
            <ResolutionAnswerRow label="القطعة الصحيحة">
              <SelectionView selection={puzzle.correctSelection} />
            </ResolutionAnswerRow>
            <ResolutionOutcome>
              {puzzle.outcome === "solved"
                ? "تم حل اللغز"
                : "انتهى التحدي قبل حل اللغز"}
            </ResolutionOutcome>
          </ResolutionReveal>
        ))}
      </div>
    </div>
  );
}
