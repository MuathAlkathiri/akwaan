"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import type { Offer } from "../bomb.api";
import { LINK_LINES, arrival, lastLine, newsText, people } from "../copy";
import { REGIONS, REGION_KEYS } from "../regions";
import { openSound } from "../sound";
import styles from "../bomb.module.css";
import { Line, RegionTable, Sheet, type Bomb } from "./parts";
import { ThrownBomb } from "./thrown-bomb";

/** As large as the screen allows, and smaller when a long name needs it. */
function Title({ children }: { children: string }) {
  const title = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    let alive = true;
    const fit = () => {
      const h1 = title.current;
      if (!alive || !h1) return;
      h1.style.setProperty("--fit", "1");
      const { clientWidth: room, scrollWidth: need } = h1;
      if (need > room)
        h1.style.setProperty("--fit", String((room / need) * 0.985));
    };
    fit();
    // Measured again once the title's own font is here.
    void document.fonts?.ready.then(fit);
    window.addEventListener("resize", fit);
    return () => {
      alive = false;
      window.removeEventListener("resize", fit);
    };
  }, [children]);
  return <h1 ref={title}>{children}</h1>;
}

/** Somebody threw a bomb at the visitor, and there is one thing to press. */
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
  const first = board?.regions.find((region) => region.place === 1);
  return (
    <section className={cn(styles.screen, styles.first)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/brand/logo-header-dark.svg"
        alt="أكوان"
        width="52"
        height="34"
        className={styles.logo}
      />
      {told && (
        <button
          type="button"
          className={styles.news}
          onClick={() => bomb.showNews(told)}
        >
          {newsText(told).title}
        </button>
      )}
      <div className={styles.title}>
        <Title>{title.join("\n")}</Title>
        <i aria-hidden />
        {line && <p>{line}</p>}
        <p className="sr-only">عندك 7 ثواني</p>
      </div>
      <div className={styles.stage}>
        <ThrownBomb />
      </div>
      <div className={styles.foot}>
        {linkLine && <p className={styles.linkLine}>{linkLine}</p>}
        {offer?.count ? (
          <p className={styles.live}>
            <Line>{`مرّت على ${people(offer.count)} وصارت عندك`}</Line>
          </p>
        ) : (
          last && (
            <p className={styles.live}>
              {last.map((part, index) =>
                index % 2 ? <bdi key={index}>{part}</bdi> : part,
              )}
            </p>
          )
        )}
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
        <div className={styles.choices}>
          {!bomb.placeFixed && (
            <button type="button" onClick={() => setSheet("region")}>
              {place ? (
                <>
                  <small>منطقتك</small>{" "}
                  {place === "outside" ? "برا السعودية" : REGIONS[place]}
                </>
              ) : (
                "من وين أنت؟"
              )}
            </button>
          )}
          <button
            type="button"
            disabled={!board}
            onClick={() => setSheet("table")}
          >
            <small>أقوى منطقة اليوم</small>{" "}
            {first ? REGIONS[first.key] : "شوف الترتيب"}
          </button>
        </div>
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
