import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  MechanicTutorialRenderer,
  SAMPLE_COMBO_TUTORIAL_SCENARIO,
  SAMPLE_EKSHIFNI_TUTORIAL_SCENARIO,
  SAMPLE_LA_TAHRIQHA_TUTORIAL_SCENARIO,
  SAMPLE_MARHALA_TUTORIAL_SCENARIO,
  SAMPLE_ODD_PIECE_V2_TUTORIAL_SCENARIO,
  SAMPLE_TRAVEL_CALL_TUTORIAL_SCENARIO,
  type ClosestTutorialScenario,
  type FirstNoteTutorialScenario,
  type RyoTutorialScenario,
} from "@/features/challenge-explainer";
import {
  PHONE_FRAME,
  SCENE_SCALE,
  SHARED_SCREEN_FRAME,
} from "@/features/challenge-explainer/scene-template";

const FIRST_NOTE_FIXTURE: FirstNoteTutorialScenario = {
  kind: "first-note",
  version: 1,
  prompt: "تعرّفوا على الأغنية من مزاد ثوانٍ قصير.",
  title: "على بالي",
  clueLabel: "السياق",
  contextualClue: "أغنية عربية معاصرة بصوت نسائي.",
  bids: [
    { team: "team-a", seconds: 8 },
    { team: "team-b", seconds: 5 },
    { team: "team-a", seconds: 3 },
  ],
  acceptedAnswers: ["على بالي"],
  firstSubmittedAnswer: "ليلة صيف",
  stealSubmittedAnswer: "على بالي",
  outcome: {
    songCount: 3,
    bids: [
      { team: "team-a", seconds: 8 },
      { team: "team-b", seconds: 5 },
      { team: "team-a", seconds: 3 },
    ],
    finalBidSeconds: 3,
    auctionWinner: "team-a",
    firstAnswerTeam: "team-a",
    firstAnswerFailed: true,
    stealTeam: "team-b",
    stolen: true,
    firstCorrectReward: 13,
    stealReward: 11,
    points: { "team-a": 0, "team-b": 11 },
    reason: "first-note.auction-steal",
  },
};

const CLOSEST_FIXTURE: ClosestTutorialScenario = {
  kind: "closest",
  version: 1,
  prompt: "في أي سنة تأسست المملكة العربية السعودية؟",
  teamAEstimate: 1930,
  teamBEstimate: 1935,
  correctValue: 1932,
  outcome: {
    teamADistance: 2,
    teamBDistance: 3,
    winnerTeam: "team-a",
    tie: false,
    mechanicTallyDelta: 1,
    matchPointDelta: 0,
    reason: "closest.absolute-distance",
  },
};

const RYO_FIXTURE: RyoTutorialScenario = {
  kind: "ryo",
  version: 1,
  prompt: "أي دولة عربية تضم مدينة البتراء الأثرية؟",
  options: [
    { id: "opt-1", label: "الأردن" },
    { id: "opt-2", label: "لبنان" },
    { id: "opt-3", label: "عُمان" },
    { id: "opt-4", label: "تونس" },
  ],
  correctOptionId: "opt-1",
  answeringSelectionOptionId: "opt-1",
  opposingDecision: "STEAL",
  outcome: {
    teamRole: "opposing",
    delta: 1,
    reason: "ryo.correct-steal",
    correct: true,
  },
};

describe("GameScene unified explainers", () => {
  it("renders scene chrome, device label pills, step counter, and fixed dimensions", () => {
    render(
      <MechanicTutorialRenderer scenario={SAMPLE_EKSHIFNI_TUTORIAL_SCENARIO} />,
    );

    expect(screen.getByTestId("scene-demo-badge")).toHaveTextContent(
      "شرح توضيحي · مو السؤال الحقيقي",
    );
    expect(screen.getByTestId("scene-step-counter")).toHaveTextContent("1 / 3");
    // The board labels every device with its name and what it is doing now.
    expect(screen.getByTestId("scene-label-team-a")).toHaveTextContent(
      "الفريق الأول· يكشف منطقة",
    );
    expect(screen.getByTestId("scene-label-shared")).toHaveTextContent(
      "الشاشة· يشوفها الكل",
    );
    expect(screen.getByTestId("scene-label-team-b")).toHaveTextContent(
      "الفريق الثاني· ينتظر دوره",
    );

    const screenFrame = screen.getByTestId("scene-screen-frame");
    expect(screenFrame).toHaveStyle({
      width: `${SHARED_SCREEN_FRAME.width}px`,
      height: `${SHARED_SCREEN_FRAME.height}px`,
    });
    expect(screenFrame.firstElementChild).toHaveStyle({
      transform: `scale(${SCENE_SCALE})`,
    });

    const phoneFrames = screen.getAllByTestId("scene-phone-frame");
    expect(phoneFrames).toHaveLength(2);
    for (const phoneFrame of phoneFrames) {
      expect(phoneFrame).toHaveStyle({
        width: `${PHONE_FRAME.width}px`,
        height: `${PHONE_FRAME.height}px`,
      });
      expect(phoneFrame.firstElementChild).toHaveStyle({
        transform: `scale(${SCENE_SCALE})`,
      });
    }

    fireEvent.click(screen.getByRole("button", { name: "التالي" }));
    expect(screen.getByTestId("scene-step-counter")).toHaveTextContent("2 / 3");
    const timeline = screen.getByTestId("scene-timeline");
    expect(timeline.querySelectorAll('[data-state="passed"]')).toHaveLength(1);
    expect(timeline.querySelectorAll('[data-state="current"]')).toHaveLength(1);
    expect(timeline.querySelectorAll('[data-state="upcoming"]')).toHaveLength(
      1,
    );
  });

  it("renders ekshifni through GameScene across all 3 steps with UnifiedChallengeResultStage and waiting phones", () => {
    render(
      <MechanicTutorialRenderer scenario={SAMPLE_EKSHIFNI_TUTORIAL_SCENARIO} />,
    );

    expect(screen.getByTestId("ekshifni-board")).toHaveAttribute(
      "data-obscured",
      "true",
    );
    expect(screen.getByTestId("ekshifni-pick-2")).toBeInTheDocument();
    expect(
      screen.getAllByTestId("ekshifni-answer-input").length,
    ).toBeGreaterThanOrEqual(1);

    fireEvent.click(screen.getByRole("button", { name: "التالي" }));
    expect(screen.getByTestId("ekshifni-board")).toHaveAttribute(
      "data-unmasked",
      "true",
    );
    expect(screen.getAllByTestId("ekshifni-reveal").length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole("button", { name: "التالي" }));
    expect(screen.getByTestId("unified-challenge-result")).toBeInTheDocument();
    expect(screen.getByTestId("ekshifni-challenge-result")).toBeInTheDocument();
    expect(screen.queryByTestId("challenge-result-continue")).toBeNull();
    const waitingPhones = screen.getAllByTestId("participant-waiting");
    expect(waitingPhones).toHaveLength(2);
    for (const phone of waitingPhones) {
      expect(phone).toHaveAttribute("data-match-complete", "false");
      expect(phone).toHaveAttribute("data-showing-result", "true");
    }
    expect(screen.queryByText(/فزتم بالمباراة/)).toBeNull();
  });

  it("renders la-tahriqha through GameScene across all 3 steps with UnifiedChallengeResultStage and waiting phones", () => {
    render(
      <MechanicTutorialRenderer
        scenario={SAMPLE_LA_TAHRIQHA_TUTORIAL_SCENARIO}
      />,
    );

    expect(
      screen.getAllByTestId("la-tahriqha-dish-name").length,
    ).toBeGreaterThan(0);
    expect(screen.getAllByTestId("la-tahriqha-phone-lock").length).toBeGreaterThan(
      0,
    );

    fireEvent.click(screen.getByRole("button", { name: "التالي" }));
    expect(screen.getAllByTestId("la-tahriqha-reveal-slots").length).toBeGreaterThan(
      0,
    );

    fireEvent.click(screen.getByRole("button", { name: "التالي" }));
    expect(screen.getByTestId("unified-challenge-result")).toBeInTheDocument();
    expect(
      screen.getByTestId("la-tahriqha-challenge-result"),
    ).toBeInTheDocument();
    expect(screen.queryByTestId("challenge-result-continue")).toBeNull();
    const waitingPhones = screen.getAllByTestId("participant-waiting");
    expect(waitingPhones).toHaveLength(2);
    for (const phone of waitingPhones) {
      expect(phone).toHaveAttribute("data-match-complete", "false");
      expect(phone).toHaveAttribute("data-showing-result", "true");
    }
    expect(screen.queryByText(/فزتم بالمباراة/)).toBeNull();
  });

  it("teaches travel-call with a good message, a blocked one, then the reveal", () => {
    const { place, travellers } = SAMPLE_TRAVEL_CALL_TUTORIAL_SCENARIO;
    const [good, stopped] = travellers;
    render(
      <MechanicTutorialRenderer
        scenario={SAMPLE_TRAVEL_CALL_TUTORIAL_SCENARIO}
      />,
    );

    // 1: both travellers write. One is getting through; one was stopped.
    const [second, first] = screen.getAllByTestId(
      "travel-call-traveller-phone",
    );
    for (const text of good.messages)
      expect(first).toHaveTextContent(text);
    expect(first.querySelector('[role="alert"]')).toBeNull();
    expect(second.querySelector('[role="alert"]')).toHaveTextContent(
      "«باريس» ممنوعة، راحت عليكم نقطة",
    );
    expect(second).not.toHaveTextContent(good.messages[0]);
    // The room's screen says neither the place nor a word anyone wrote.
    const room = () => screen.getByTestId("travel-call-tv-play");
    for (const secret of [place.name, ...good.messages, stopped.blocked!])
      expect(room()).not.toHaveTextContent(secret);

    // 2: each team reads its own messages beside its own pin.
    fireEvent.click(screen.getByRole("button", { name: "التالي" }));
    const phones = screen.getAllByTestId("travel-call-phone-play");
    expect(phones).toHaveLength(2);
    expect(phones[1]).toHaveTextContent(good.messages[0]);
    expect(phones[1]).not.toHaveTextContent(stopped.messages[0]);
    expect(phones[0]).toHaveTextContent(stopped.messages[0]);
    expect(phones[0]).not.toHaveTextContent(stopped.blocked!);
    expect(screen.queryByText(place.name)).toBeNull();

    // 3: the place, what each side wrote, and what the word cost.
    fireEvent.click(screen.getByRole("button", { name: "التالي" }));
    expect(screen.getAllByText(place.name).length).toBeGreaterThan(0);
    expect(screen.getByTestId("travel-call-story-1")).toHaveTextContent(
      "3 نقاط",
    );
    expect(screen.getByTestId("travel-call-story-2")).toHaveTextContent(
      stopped.blocked!,
    );
    expect(screen.getByTestId("travel-call-story-2")).toHaveTextContent(
      "وراحت وحدة بكلمة ممنوعة",
    );
    expect(screen.getAllByTestId("travel-call-phone-reveal")).toHaveLength(2);
  });

  it("bounds tutorial audio at the attempt and steal bids", () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    const pause = vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    const audioUrl = "/tutorial-media/first-note/ala-baly-intro-15s.m4a";
    const view = render(
      <MechanicTutorialRenderer scenario={{ ...FIRST_NOTE_FIXTURE, audioUrl }} />,
    );
    try {
      expect(view.container.querySelector("audio")).toBeNull();
      fireEvent.click(screen.getByRole("button", { name: "التالي" }));
      const audio = view.container.querySelector("audio");
      if (!audio) throw new Error("Expected shared-screen tutorial audio");
      expect(audio).toHaveAttribute("src", audioUrl);
      for (const [label, seconds] of [["المحاولة", 3], ["السرقة", 5]] as const) {
        fireEvent.click(screen.getByRole("button", { name: new RegExp(label) }));
        expect(play).toHaveBeenCalled();
        expect(audio.currentTime).toBe(0);
        audio.currentTime = seconds + 0.2;
        fireEvent.timeUpdate(audio);
        expect(audio.currentTime).toBe(seconds);
        expect(pause).toHaveBeenCalled();
        play.mockClear();
        pause.mockClear();
      }
      fireEvent.click(screen.getByRole("button", { name: "التالي" }));
      expect(view.container.querySelector("audio")).toBeNull();
      expect(pause).toHaveBeenCalled();
    } finally {
      view.unmount();
      play.mockRestore();
      pause.mockRestore();
    }
  });

  it("renders first-note through GameScene with a bid slider and UnifiedChallengeResultStage on step 3", () => {
    render(<MechanicTutorialRenderer scenario={FIRST_NOTE_FIXTURE} />);

    expect(screen.getByTestId("first-note-bid-slider")).toBeInTheDocument();
    expect(screen.getByTestId("first-note-submit-bid")).toBeInTheDocument();
    expect(
      screen.getByTestId("first-note-auction-waiting"),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "التالي" }));
    expect(screen.getAllByTestId("first-note-reveal-center").length).toBeGreaterThan(
      0,
    );

    fireEvent.click(screen.getByRole("button", { name: "التالي" }));
    expect(screen.getByTestId("unified-challenge-result")).toBeInTheDocument();
    expect(
      screen.getByTestId("first-note-challenge-result"),
    ).toBeInTheDocument();
    expect(screen.queryByTestId("challenge-result-continue")).toBeNull();
    const waitingPhones = screen.getAllByTestId("participant-waiting");
    expect(waitingPhones).toHaveLength(2);
    for (const phone of waitingPhones) {
      expect(phone).toHaveAttribute("data-match-complete", "false");
      expect(phone).toHaveAttribute("data-showing-result", "true");
    }
    expect(screen.queryByText(/فزتم بالمباراة/)).toBeNull();
  });

  it("derives slider bounds for closest and uses المؤشر wording", () => {
    render(<MechanicTutorialRenderer scenario={CLOSEST_FIXTURE} />);

    expect(
      screen.getByText("الفريقين يقدّرون الرقم بالمؤشر في نفس الوقت."),
    ).toBeInTheDocument();
    expect(screen.queryByText(/سلايدر/)).toBeNull();
    expect(screen.getAllByRole("slider")).toHaveLength(2);

    fireEvent.click(screen.getByRole("button", { name: "التالي" }));
    fireEvent.click(screen.getByRole("button", { name: "التالي" }));
    const waitingPhones = screen.getAllByTestId("participant-waiting");
    expect(waitingPhones).toHaveLength(2);
    for (const phone of waitingPhones) {
      expect(phone).toHaveAttribute("data-match-complete", "false");
    }
  });

  it("locks both ryo teams in step 2 and shows the dynamic explanation line", () => {
    render(<MechanicTutorialRenderer scenario={RYO_FIXTURE} />);

    fireEvent.click(screen.getByRole("button", { name: "التالي" }));
    expect(screen.getByTestId("ryo-explain-line")).toHaveTextContent(
      "الفريق الأول جاوب صح، والفريق الثاني قرأهم صح وسرق النقطة.",
    );
    // Both teams' drawn phones are in: locked, or already showing the result.
    const phones = screen.getAllByTestId("drawn-phone");
    expect(phones).toHaveLength(2);
    for (const phone of phones) {
      expect(["locked", "result"]).toContain(phone.dataset.phoneState);
    }
    expect(screen.getByTestId("teams-stage")).not.toHaveTextContent("يختارون");
  });

  it("shows the bank-or-continue decision on combo step 2 and UnifiedChallengeResultStage on step 3", () => {
    render(
      <MechanicTutorialRenderer scenario={SAMPLE_COMBO_TUTORIAL_SCENARIO} />,
    );

    fireEvent.click(screen.getByRole("button", { name: "التالي" }));
    // The board's second step: the decision after a right answer, with the
    // opponent's break still in hand and the run's balance on the ladder.
    expect(screen.queryByTestId("combo-answer-input")).toBeNull();
    expect(screen.getByTestId("combo-stage")).toHaveTextContent(
      "نوقف ولا نكمّل؟",
    );
    // The deciding team's phone holds the choice; the opponent's «ورّطهم»
    // stays secret, so nothing on the board says whether it is still in hand.
    expect(screen.getByTestId("combo-phone-decision")).toBeInTheDocument();
    expect(screen.getByTestId("combo-streak-points")).toHaveTextContent("2");

    fireEvent.click(screen.getByRole("button", { name: "التالي" }));
    expect(screen.getByTestId("unified-challenge-result")).toBeInTheDocument();
    expect(screen.getByTestId("combo-challenge-result")).toBeInTheDocument();
    expect(screen.queryByTestId("challenge-result-continue")).toBeNull();
    const waitingPhones = screen.getAllByTestId("participant-waiting");
    expect(waitingPhones).toHaveLength(2);
    for (const phone of waitingPhones) {
      expect(phone).toHaveAttribute("data-match-complete", "false");
      expect(phone).toHaveAttribute("data-showing-result", "true");
    }
  });

  it("renders odd-piece puzzle cards inside UnifiedChallengeResultStage and keeps MarhalaScreen on step 3", () => {
    const { unmount } = render(
      <MechanicTutorialRenderer
        scenario={SAMPLE_ODD_PIECE_V2_TUTORIAL_SCENARIO}
        world={{ id: "world-1", name: "عالم السيارات", occurrenceIndex: 0 }}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "التالي" }));
    fireEvent.click(screen.getByRole("button", { name: "التالي" }));
    expect(screen.getByTestId("unified-challenge-result")).toBeInTheDocument();
    expect(screen.getByTestId("odd-piece-result-puzzle-0")).toBeInTheDocument();
    // Its own canvas since the redesign (batch 5): the way on names the next
    // challenge, as on every redesigned result.
    expect(
      screen.getByTestId("challenge-result-continue-preview"),
    ).toHaveTextContent("التحدي الجاي");
    expect(screen.queryByTestId("challenge-result-continue")).toBeNull();
    // No navy World header over an own canvas.
    expect(screen.getAllByTestId("participant-waiting")).toHaveLength(2);
    unmount();

    render(
      <MechanicTutorialRenderer scenario={SAMPLE_MARHALA_TUTORIAL_SCENARIO} />,
    );
    fireEvent.click(screen.getByRole("button", { name: "التالي" }));
    fireEvent.click(screen.getByRole("button", { name: "التالي" }));
    expect(screen.getByTestId("marhala-screen")).toHaveAttribute(
      "data-marhala-phase",
      "completed",
    );
    expect(screen.getAllByTestId("participant-waiting")).toHaveLength(2);
  });
});
