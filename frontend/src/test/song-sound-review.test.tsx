import { expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { CandidateQuestionView } from "@/features/content-engine-review/candidate-question-view";
import type { ReviewCandidate } from "@/features/content-engine-review/types";

it("a question asked by ear names the songs in its clip, their pages and their rights", () => {
  render(
    <CandidateQuestionView
      showOptions
      candidate={
        {
          candidateId: "s1",
          authoring: {
            songSound: {
              answer: "المقطع الثاني: «لحن أ» (مطرب أ) نزلت 1991",
              songs: [
                { title: "لحن ب", singer: "مطرب ب", source: "library", url: "https://music.apple.com/sa/song/2" },
                { title: "Song A", singer: "", source: "live", url: "javascript:alert(1)" },
              ],
            },
          },
          mediaPlan: [
            {
              slotKey: "item-audio",
              purpose: "gameplay",
              required: true,
              status: "resolved",
              asset: { url: "/uploads/x.mp3" },
              provenance: { acquisition: "retrieve", provider: "song-sound", licenceNote: "not cleared (D-012)" },
            },
          ],
          draft: {
            prompt: { ar: "أي وحدة الأقدم؟" },
            answerPayload: {
              mode: "multiple_choice",
              options: [{ id: "a", label: { ar: "المقطع الأول" } }],
              correctOptionId: "a",
            },
          },
        } as unknown as ReviewCandidate
      }
    />,
  );
  const songs = screen.getAllByTestId("song-sound-song");
  expect(songs.map((song) => song.textContent)).toEqual(["لحن ب(مطرب ب)المصدر", "Song A"]);
  expect(screen.getByTestId("batch-card-song-sound")).toHaveTextContent("نزلت 1991");
  expect(screen.getByTestId("batch-card-song-sound")).toHaveTextContent("not cleared (D-012)");
});
