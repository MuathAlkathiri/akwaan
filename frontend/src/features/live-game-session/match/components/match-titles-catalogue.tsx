"use client";

import { LookStage } from "@/components/look/look-stage";
import { MATCH_TITLE_DEFINITIONS } from "../match-end-titles";
import { KeyWordTitle } from "./key-word-title";
import { TitleDrawing } from "./match-end-pieces";

/**
 * Every title a challenge can award, for review («كل الألقاب»). Not part of
 * the game: the bench shows it so the drawings and their wording can
 * be checked side by side.
 */
export function MatchTitlesCatalogue() {
  return (
    <div dir="rtl">
    <LookStage
      data-testid="match-titles-catalogue"
      className="box-border flex min-h-dvh flex-col gap-[22px] px-10 pb-[30px] pt-[26px] font-play"
    >
      <KeyWordTitle text="كل الألقاب" className="text-[42px]" />
      <ul className="m-0 grid flex-1 list-none grid-cols-3 gap-4 p-0">
        {MATCH_TITLE_DEFINITIONS.map((title) => (
          <li
            key={title.key}
            className="box-border flex items-center gap-4 rounded-[24px] bg-[var(--look-cream)] px-5 py-3 text-[color:var(--look-ink)]"
          >
            <TitleDrawing titleKey={title.key} className="size-[92px]" />
            <span className="min-w-0">
              <span className="block text-[17px] font-bold leading-6 text-[color:var(--look-purple)]">
                {title.challengeAr}
              </span>
              <strong className="block text-[29px] font-normal leading-10 [font-family:var(--look-title-font)]">
                {title.titleAr}
              </strong>
              <span className="block text-[17px] leading-[25px] text-brand-slate">
                {title.descriptionAr}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </LookStage>
    </div>
  );
}
