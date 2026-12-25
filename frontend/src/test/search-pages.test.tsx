import { existsSync } from "node:fs";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import AnimeQuizPage from "@/app/anime-quiz/page";
import GroupGamesPage from "@/app/group-games/page";
import GuessTheSongPage from "@/app/guess-the-song/page";
import WorldsIndexPage from "@/app/worlds/page";

/**
 * What a search engine reads: the server's HTML, with no script run. Every
 * answer has to be in it, though the reader sees it only after a tap.
 */
const serverPage = (page: ReactElement) =>
  new DOMParser().parseFromString(renderToStaticMarkup(page), "text/html");

const text = (element: Element | null) => element?.textContent?.trim() ?? "";
const hrefs = (root: ParentNode) =>
  [...root.querySelectorAll("a")].map((link) => link.getAttribute("href"));

const PAGES = [
  { path: "/group-games", page: <GroupGamesPage />, quiz: 0 },
  { path: "/guess-the-song", page: <GuessTheSongPage />, quiz: 5 },
  { path: "/anime-quiz", page: <AnimeQuizPage />, quiz: 10 },
];
const PATHS = PAGES.map(({ path }) => path);

describe.each(PAGES)("$path in the server's HTML", ({ path, page, quiz }) => {
  const html = serverPage(page);
  const questions = [...html.querySelectorAll("details")];

  it("has one main title", () => {
    expect(html.querySelectorAll("h1")).toHaveLength(1);
  });

  it("tells a search engine the questions it shows, and only those", () => {
    const data = JSON.parse(
      text(html.querySelector('script[type="application/ld+json"]')),
    );
    expect(data["@type"]).toBe("FAQPage");
    const shown = questions.slice(quiz).map((item) => ({
      question: text(item.querySelector("summary")?.firstChild as Element),
      answer: text(item.querySelector("p")),
    }));
    expect(
      data.mainEntity.map(
        (entry: { name: string; acceptedAnswer: { text: string } }) => ({
          question: entry.name,
          answer: entry.acceptedAnswer.text,
        }),
      ),
    ).toEqual(shown);
    expect(shown.length).toBeGreaterThan(2);
  });

  it("holds every quiz answer, closed until it is asked for", () => {
    const asked = questions.slice(0, quiz);
    expect(asked).toHaveLength(quiz);
    for (const item of asked) {
      expect(item.hasAttribute("open")).toBe(false);
      expect(text(item.querySelector("p"))).not.toBe("");
    }
  });

  it("leads to the game, the trial and the other two pages", () => {
    expect(hrefs(html)).toEqual([
      "/",
      "/try",
      ...PATHS.filter((other) => other !== path),
    ]);
  });

  it("uses pictures that exist, with their size set", () => {
    const pictures = [...html.querySelectorAll("img")];
    expect(pictures.length).toBeGreaterThan(0);
    for (const picture of pictures) {
      expect(existsSync(`public${picture.getAttribute("src")}`)).toBe(true);
      expect(picture.getAttribute("width")).toBeTruthy();
      expect(picture.getAttribute("height")).toBeTruthy();
    }
  });
});

it("the Worlds page links to all three", () => {
  expect(hrefs(serverPage(<WorldsIndexPage />))).toEqual(
    expect.arrayContaining(PATHS),
  );
});
