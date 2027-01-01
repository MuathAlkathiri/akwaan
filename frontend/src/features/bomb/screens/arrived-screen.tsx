"use client";

import { useState } from "react";
import { BombMark } from "@/features/live-game-session/match/components/stage/bomb-dial";
import { cn } from "@/lib/utils";
import type { Offer } from "../bomb.api";
import { LINK_LINES, arrival, lastLine, newsText, people } from "../copy";
import { REGIONS, REGION_KEYS } from "../regions";
import { openSound } from "../sound";
import styles from "../bomb.module.css";
import { Line, RegionTable, Sheet, type Bomb } from "./parts";

/** The bomb drops into the visitor's hands, with one thing to press. */
export function ArrivedScreen({
  bomb,
  offer,
}: {
  bomb: Bomb;
  offer: Offer | null;
}) {
  const [sheet, setSheet] = useState<"region" | "table" | null>(null);
  const { board, news, place } = bomb;
  const { title, line } = arrival(offer);
  const last = lastLine(board?.last ?? null);
  // The one that can still carry a name first.
  const told = news.find((item) => item.canName) ?? news[0];
  const linkLine =
    offer && offer.linkState !== "none" && offer.linkState !== "ok"
      ? LINK_LINES[offer.linkState]
      : null;
  return (
    <section className={styles.screen}>
      <div className={styles.board}>
        {told && (
          <button
            type="button"
            className={styles.news}
            onClick={() => bomb.showNews(told)}
          >
            {newsText(told).title}
          </button>
        )}
        {!!offer?.count && (
          <p className={styles.lead}>
            <Line>{`مرّت على ${people(offer.count)} وصارت عندك`}</Line>
          </p>
        )}
        {!!board?.blewUpToday && (
          <p>
            <Line>{`انفجرت اليوم على ${people(board.blewUpToday)}`}</Line>
          </p>
        )}
        {!!board?.longestToday && (
          <p>
            <Line>{`أطول قنبلة اليوم: مرّت على ${people(board.longestToday)}`}</Line>
          </p>
        )}
        {last && <p>{last}</p>}
      </div>
      <div className={styles.middle}>
        <div className={cn(styles.bomb, styles.drop)}>
          <BombMark className={cn("size-full", styles.sway)} />
        </div>
      </div>
      {linkLine && <p className={styles.linkLine}>{linkLine}</p>}
      <h1>{title}</h1>
      <p className={styles.under}>
        <Line>{line}</Line>
      </p>
      {bomb.notice && (
        <p role="alert" className={styles.notice}>
          {bomb.notice}
        </p>
      )}
      <button
        type="button"
        className={styles.go}
        aria-busy={bomb.busy}
        onClick={() => {
          openSound();
          bomb.grab();
        }}
      >
        امسكها
      </button>
      <div className={styles.small}>
        {!bomb.placeFixed && (
          <button type="button" onClick={() => setSheet("region")}>
            {!place ? (
              "من وين أنت؟"
            ) : (
              <>
                {place === "outside"
                  ? "أنت برا السعودية؟"
                  : `أنت من ${REGIONS[place]}؟`}{" "}
                <u>غيّرها</u>
              </>
            )}
          </button>
        )}
        {board && (
          <button type="button" onClick={() => setSheet("table")}>
            <u>أقوى منطقة اليوم</u>
          </button>
        )}
      </div>
      {sheet === "region" && (
        <Sheet title="من وين أنت؟" onClose={() => setSheet(null)}>
          <h2>من وين أنت؟</h2>
          <div className={styles.regions}>
            {[...REGION_KEYS, "outside" as const].map((key) => (
              <button
                key={key}
                type="button"
                aria-pressed={key === place}
                onClick={() => {
                  bomb.choosePlace(key);
                  setSheet(null);
                }}
              >
                {key === "outside" ? "برا السعودية" : REGIONS[key]}
              </button>
            ))}
          </div>
        </Sheet>
      )}
      {sheet === "table" && (
        <Sheet title="أقوى منطقة اليوم" onClose={() => setSheet(null)}>
          <RegionTable board={board} place={place} />
        </Sheet>
      )}
    </section>
  );
}
