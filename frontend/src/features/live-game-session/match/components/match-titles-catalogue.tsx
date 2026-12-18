"use client";

import { MATCH_TITLE_DEFINITIONS } from "../match-end-titles";
import { TitleBadge } from "./match-end-pieces";

/**
 * Every title a challenge can award, for review («كل الألقاب»). Not part of
 * the game: the bench shows it so the twelve drawings and their wording can
 * be checked side by side.
 */
export function MatchTitlesCatalogue() {
  return (
    <div
      dir="rtl"
      data-testid="match-titles-catalogue"
      className="box-border flex min-h-dvh flex-col gap-[22px] bg-[#F5F2FD] px-10 pb-[30px] pt-[26px] font-play text-[hsl(var(--brand-navy))]"
    >
      <h1 className="m-0 text-[38px] font-bold leading-[54px]">كل الألقاب</h1>
      <ul className="m-0 grid flex-1 list-none grid-cols-3 gap-4 p-0">
        {MATCH_TITLE_DEFINITIONS.map((title) => (
          <li
            key={title.key}
            className="box-border flex items-center gap-3.5 rounded-[22px] border-[3px] border-[hsl(var(--brand-navy))] bg-white px-4 py-3"
          >
            <TitleBadge titleKey={title.key} className="size-[92px] p-3" />
            <span className="min-w-0">
              <span className="block text-[17px] font-bold leading-6 text-[#57429F]">
                {title.challengeAr}
              </span>
              <strong className="block text-[28px] font-bold leading-10">
                {title.titleAr}
              </strong>
              <span className="block text-[17px] leading-[25px] text-[#4A5468]">
                {title.descriptionAr}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
