import { readFileSync } from "node:fs";
import { createRef } from "react";
import { act, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PageBanner } from "@/components/akwaan/page-banner";
import look from "@/components/look/look.module.css";
import { LookButton } from "@/components/look/look-button";
import { LookCharacter } from "@/components/look/look-character";
import { LookStage } from "@/components/look/look-stage";
import { LookTitle } from "@/components/look/look-title";
import { worldColour } from "@/lib/world-colour";
import { HowToPlayPage } from "@/features/how-to-play/components/how-to-play-page";
import { PLAYER_CHARACTER_KEYS } from "@/features/live-game-session/components/player-characters";
import { MatchScoreHud } from "@/features/live-game-session/match/components/match-score-hud";
import * as recap from "@/features/live-game-session/match/components/ryo-result-recap";
import * as celebration from "@/features/live-game-session/match/components/stage/celebration";
import {
  ChallengePhoneCount,
  ChallengeTvCount,
} from "@/features/live-game-session/match/components/stage/challenge-count-screens";
import { PhoneFrameBody } from "@/features/live-game-session/match/components/stage/phone-frame";
import {
  ChallengeTeamSlotContext,
  ChallengeWorldNameContext,
} from "@/features/live-game-session/match/components/stage/stage-context";

const CSS_LOOK = readFileSync("src/components/look/look.module.css", "utf8");
const CSS_STAGE = readFileSync(
  "src/features/live-game-session/match/components/stage/stage.module.css",
  "utf8",
);
const POSES = ["stand", "cheer", "sad", "phone"] as const;

describe("world colour", () => {
  it("reads a World by its Arabic name, with or without «عالم»", () => {
    expect(worldColour("الأكل")).toBe("#A34E12");
    expect(worldColour("عالم الأكل")).toBe("#A34E12");
    expect(worldColour("الدول")).toBe("#0F6F86");
  });

  it("reads a World by its slug and by the pale colour older screens pass", () => {
    expect(worldColour("music")).toBe("#14496B");
    expect(worldColour("world-1787503885931")).toBe("#7A1F28");
    expect(worldColour("#FAEBD2")).toBe("#7A5520");
  });

  it("knows football and the countries by slug too", () => {
    expect(worldColour("test")).toBe("#1F6B35");
    expect(worldColour("world")).toBe("#0F6F86");
  });

  it("falls back to the games' purple", () => {
    expect(worldColour("unknown")).toBe("#4A2A9E");
    expect(worldColour("")).toBe("#4A2A9E");
  });
});

describe("look stage", () => {
  it("lights the page in the World's colour and marks itself for the shell", () => {
    const { container } = render(
      <LookStage glow="#A34E12" className="extra">
        <p>داخل</p>
      </LookStage>,
    );
    const stage = container.firstElementChild as HTMLElement;
    expect(stage).toHaveAttribute("data-look-stage");
    expect(stage.style.getPropertyValue("--look-glow")).toBe("#A34E12");
    expect(stage).toHaveClass("extra");
    expect(screen.getByText("داخل")).toBeInTheDocument();
  });
});

describe("one light for every page", () => {
  const read = (path: string) =>
    readFileSync(`src/${path}`, "utf8");

  it("the home page and the stage draw the same definition", () => {
    expect(CSS_LOOK.match(/--look-light:/g)).toHaveLength(1);
    expect(CSS_LOOK).toMatch(/\.stage,\s*\.glow \{\s*--look-light:/);
    const stage = CSS_LOOK.match(/\n\.stage \{[^}]*\}/)![0];
    expect(stage).toMatch(
      /background-image:\s*var\(--look-grain\),\s*var\(--look-light\)/,
    );
    const home = read("features/worlds/components/home/home-worlds.module.css");
    expect(home).toContain("background: var(--look-light)");
    expect(home).not.toContain("radial-gradient");
  });

  it("lies under one film grain on every charcoal ground, and no dots", () => {
    const home = "features/worlds/components/home";
    const grounds = [
      "components/look/look.module.css",
      "components/layout/header.tsx",
      "components/layout/footer.tsx",
      "features/match-setup/components/match-setup.module.css",
      `${home}/worlds-home.module.css`,
      `${home}/home-worlds.module.css`,
      `${home}/home-all-challenges.module.css`,
    ];
    for (const path of grounds) {
      expect(read(path), path).toMatch(/--look-grain/);
      expect(read(path), path).not.toMatch(/--dots|22px 22px|1\.7px/);
    }
    // Two small tiles, their strength in their own alpha: nothing to blend.
    for (const tile of ["grain", "grain-soft"]) {
      expect(read("app/globals.css")).toContain(
        `url("../components/look/${tile}.webp")`,
      );
      expect(
        readFileSync(`src/components/look/${tile}.webp`).length,
      ).toBeLessThan(25 * 1024);
    }
  });

  it("meets the site's header and footer without a line", () => {
    render(<PageBanner title="الأسعار" lead="سطر" />);
    expect(screen.getByTestId("page-banner")).toHaveClass(look.underHeader!);
    const { container } = render(<HowToPlayPage />);
    expect(container.querySelector("[data-look-stage]")).toHaveClass(
      look.betweenBars!,
    );
    // The same greys the header is, and the footer starts with.
    const join = CSS_LOOK.match(/\n\.betweenBars \{[^}]*\}/)![0];
    expect(join).toMatch(/linear-gradient\(var\(--look-page\), transparent/);
    expect(join).toMatch(/to top, var\(--look-edge\), transparent/);
  });

  it("stays behind the top of a long page instead of stretching down it", () => {
    expect(CSS_LOOK).toMatch(/closest-side at 50% min\(44%, \d+px\)/);
  });
});

describe("what the review of the shared pieces found", () => {
  it("LookStage works without a glow", () => {
    const { container } = render(<LookStage>داخل</LookStage>);
    const stage = container.firstElementChild as HTMLElement;
    expect(stage.style.getPropertyValue("--look-glow")).toBe("");
    expect(CSS_LOOK).toMatch(/--look-glow: #4a2a9e;/);
  });

  it("the page stays dark in a browser that cannot mix the glow", () => {
    const stage = CSS_LOOK.match(/\.stage \{[^}]*\}/)![0];
    expect(stage).toMatch(/background-color: var\(--look-ground\);/);
    expect(stage).not.toMatch(/\bbackground:/);
  });

  it("the count has a size in a browser without container units", () => {
    for (const line of CSS_STAGE.match(/--q: [^;]*;/g) ?? [])
      if (!/cq/.test(line)) return;
    throw new Error("every --q needs container units");
  });

  it("LookTitle takes another size from its caller", () => {
    render(<LookTitle mark="الأسعار" className="text-[34px]" />);
    const title = screen.getByRole("heading");
    expect(title).toHaveClass("text-[34px]");
    expect(title.className).not.toMatch(/clamp/);
    expect(CSS_LOOK).not.toMatch(/h[12]\.title/);
  });

  it("LookButton passes its ref on, so a dialog can return focus to it", () => {
    const ref = createRef<HTMLButtonElement>();
    render(<LookButton ref={ref}>كمّلوا</LookButton>);
    expect(ref.current).toBe(screen.getByRole("button"));
  });

  it("PageBanner keeps a caller's notice off the dark page", () => {
    render(
      <PageBanner title="الأسعار" lead="سطر">
        <p>والشراء يفتح قريب</p>
      </PageBanner>,
    );
    expect(
      screen.getByText("والشراء يفتح قريب").closest("[data-look-stage]"),
    ).toBeNull();
    expect(
      screen.getByRole("heading").closest("[data-look-stage]"),
    ).not.toBeNull();
  });

  it("a cream surface turns its own text back to ink on a dark page", () => {
    render(
      <LookStage>
        <PhoneFrameBody>داخل</PhoneFrameBody>
      </LookStage>,
    );
    expect(screen.getByTestId("phone-frame-body")).toHaveClass(look.light!);
  });
});

describe("look title", () => {
  it("title underlines one word", () => {
    const { container } = render(<LookTitle mark="المباراة">ألقاب </LookTitle>);
    const title = screen.getByRole("heading", { level: 1 });
    expect(title).toHaveTextContent("ألقاب المباراة");
    expect(container.querySelectorAll("h1")).toHaveLength(1);
    expect(title.querySelectorAll("mark")).toHaveLength(1);
    expect(title.querySelector("mark")).toHaveTextContent("المباراة");
  });

  it("can be a section's heading", () => {
    render(
      <LookTitle as="h2" mark="أخذها؟">
        مين{" "}
      </LookTitle>,
    );
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(
      "مين أخذها؟",
    );
  });
});

describe("look button", () => {
  it("stays a button with its own props in every tone", () => {
    const press = vi.fn();
    for (const tone of ["gold", "quiet", "cream"] as const) {
      const view = render(
        <LookButton tone={tone} onClick={press}>
          يلا
        </LookButton>,
      );
      const button = screen.getByRole("button", { name: "يلا" });
      expect(button).toHaveAttribute("data-tone", tone);
      button.click();
      view.unmount();
    }
    expect(press).toHaveBeenCalledTimes(3);
  });
});

describe("look character", () => {
  it("every character has every pose", () => {
    for (const characterKey of PLAYER_CHARACTER_KEYS) {
      const drawings = POSES.map((pose) => {
        const { container, unmount } = render(
          <LookCharacter characterKey={characterKey} pose={pose} />,
        );
        const svg = container.querySelector("svg");
        expect(svg, `${characterKey} ${pose}`).not.toBeNull();
        expect(svg).toHaveAttribute("aria-hidden", "true");
        expect(svg).toHaveAttribute("data-character", characterKey);
        const drawing = svg!.innerHTML;
        unmount();
        return drawing;
      });
      expect(new Set(drawings).size, characterKey).toBe(POSES.length);
    }
  });

  it("draws nothing for a character this build has never seen", () => {
    const { container } = render(
      <LookCharacter characterKey="wizard" pose="stand" />,
    );
    expect(container.querySelector("svg")).toBeNull();
  });
});

describe("long names", () => {
  it("trims a 20-letter name and keeps the score in its own element", () => {
    const long = "فريق الأبطال الكبار";
    render(
      <MatchScoreHud
        teams={[
          { id: "a", name: `${long}ة`, score: 12 },
          { id: "b", name: "Los Galácticos FC 11", score: 7 },
        ]}
        canScore={false}
        canArmDouble={false}
        onScore={() => undefined}
        onArmDouble={() => undefined}
      />,
    );
    for (const [name, score] of [
      [`${long}ة`, "12"],
      ["Los Galácticos FC 11", "7"],
    ] as const) {
      const label = screen.getByText(name);
      expect(label.className).toMatch(/\btruncate\b/);
      expect(label).not.toHaveTextContent(score);
      expect(screen.getByText(score)).toBeInTheDocument();
    }
  });
});

describe("the count", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  const teams = [
    { id: "a", slot: "1" as const },
    { id: "b", slot: "2" as const },
  ];

  it("shows the name, the World and both teams before the first number", () => {
    render(
      <ChallengeWorldNameContext.Provider value="عالم الأكل">
        <ChallengeTvCount
          title="القنبلة"
          teams={teams}
          startAt={Date.now() + 1200}
          rayColor="#FFF0B8"
        />
      </ChallengeWorldNameContext.Provider>,
    );
    const stage = screen.getByTestId("challenge-tv-count");
    expect(within(stage).getByRole("heading")).toHaveTextContent("القنبلة");
    expect(stage).toHaveTextContent("عالم الأكل");
    expect(stage.querySelectorAll("[data-count-team]")).toHaveLength(2);
    expect(stage).toHaveAttribute("data-step", "before");
    expect(stage.style.getPropertyValue("--look-glow")).toBe("#A34E12");
    // No empty disc: before «3» the clock is there for a screen reader only.
    expect(screen.getByRole("timer")).toHaveTextContent("");
  });

  it.each([
    ["كرة القدم", "عالم كرة القدم"],
    ["عالم كرة القدم", "عالم كرة القدم"],
    [" عالم الأكل ", "عالم الأكل"],
    ["العالمية", "عالم العالمية"],
  ])("writes the World «%s» as «%s»", (stored, shown) => {
    render(
      <ChallengeWorldNameContext.Provider value={stored}>
        <ChallengePhoneCount title="القنبلة" startAt={Date.now() + 1200} />
      </ChallengeWorldNameContext.Provider>,
    );
    expect(screen.getByText(shown, { exact: true })).toBeInTheDocument();
  });

  it("moves the characters with the server's step and raises their arms on «يلا!»", () => {
    vi.useFakeTimers();
    render(
      <ChallengeTvCount
        title="القنبلة"
        teams={teams}
        startAt={Date.now()}
        rayColor="#FFF0B8"
      />,
    );
    const stage = screen.getByTestId("challenge-tv-count");
    const poses = () =>
      [...stage.querySelectorAll("[data-count-team] svg")].map((svg) =>
        svg.getAttribute("data-pose"),
      );
    expect(stage).toHaveAttribute("data-step", "0");
    expect(poses()).toEqual(["stand", "stand"]);
    act(() => void vi.advanceTimersByTime(1400));
    expect(stage).toHaveAttribute("data-step", "2");
    act(() => void vi.advanceTimersByTime(650));
    expect(stage).toHaveAttribute("data-step", "3");
    expect(poses()).toEqual(["cheer", "cheer"]);
    expect(screen.getByRole("timer")).toHaveTextContent("يلا!");
  });

  it("shows a phone its own team's character", () => {
    render(
      <ChallengeTeamSlotContext.Provider value="2">
        <ChallengePhoneCount title="القنبلة" startAt={Date.now() + 1200} />
      </ChallengeTeamSlotContext.Provider>,
    );
    const team = screen
      .getByTestId("challenge-phone-count")
      .querySelectorAll("[data-count-team]");
    expect(team).toHaveLength(1);
    expect(team[0]).toHaveAttribute("data-count-team", "2");
  });
});

describe("the celebration", () => {
  it("is still exported from «اقرأ خصمك»'s recap", () => {
    expect(recap.Crown).toBe(celebration.Crown);
    expect(recap.Confetti).toBe(celebration.Confetti);
    expect(recap.WinSound).toBe(celebration.WinSound);
  });
});
