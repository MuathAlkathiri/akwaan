"use client";

import { useState } from "react";
import { LookCharacter } from "@/components/look/look-character";
import {
  BombMark,
  BoomBurst,
} from "@/features/live-game-session/match/components/stage/bomb-dial";
import { cn } from "@/lib/utils";
import { bombApi, type RegionPlace, type ThrowState } from "../bomb.api";
import { movedLine, newsText, survivedBefore } from "../copy";
import styles from "../bomb.module.css";
import {
  Ending,
  Line,
  MiniLink,
  RegionTable,
  SignName,
  type Bomb,
} from "./parts";

/** What is left of the page after it went off here. */
export function BlewUpScreen({
  bomb,
  turnId,
  count,
  moved,
}: {
  bomb: Bomb;
  turnId: string;
  count: number;
  moved: RegionPlace | null;
}) {
  return (
    <section className={cn(styles.screen, styles.wreck)}>
      <div className={styles.middle}>
        <div className={styles.fire}>
          <BoomBurst className="!size-full" />
        </div>
      </div>
      <h1>انفجرت عندك</h1>
      <p className={styles.under}>
        <Line>{survivedBefore(count)}</Line>
      </p>
      <SignName
        label="اعترف"
        said={(name) => `الكل يشوف الحين: انفجرت عند ${name}`}
        onSign={(name) => bomb.sign({ turnId }, name)}
      />
      <Ending
        bomb={bomb}
        outcome="blew-up"
        count={count}
        moved={movedLine(moved)}
      />
    </section>
  );
}

/** What became of a throw. */
export function NewsScreen({
  bomb,
  state: told,
}: {
  bomb: Bomb;
  state: ThrowState;
}) {
  const [state, setState] = useState(told);
  const { title, line } = newsText(state);
  const target = state.target?.name ?? "واحد ما اعترف";
  return (
    <section className={styles.screen}>
      <div className={styles.middle}>
        <LookCharacter
          characterKey="astronaut"
          pose={state.state === "expired" ? "sad" : "cheer"}
          className={styles.character}
        />
      </div>
      <h1>{title}</h1>
      <p className={styles.under}>
        <Line>{line}</Line>
      </p>
      {told.canName && (
        <SignName
          label="أنا رميتها"
          said={(name) =>
            `الكل يشوف الحين: انفجرت عند ${target}، ورماها عليه ${name}`
          }
          onSign={async (name) => {
            const result = await bomb.sign({ throwId: told.throwId }, name);
            // The one it went off on may have confessed since this was told.
            await bombApi.thrown(told.throwId).then(setState, () => undefined);
            return result;
          }}
        />
      )}
      <MiniLink />
      <button type="button" className={styles.quiet} onClick={bomb.another}>
        امسك قنبلة ثانية
      </button>
      <RegionTable board={bomb.board} place={bomb.place} />
    </section>
  );
}

/** Back on a day it already went off here. */
export function LockedScreen({ bomb }: { bomb: Bomb }) {
  const told = bomb.news.find((item) => item.canName) ?? bomb.news[0];
  return (
    <section className={styles.screen}>
      {told && (
        <div className={styles.board}>
          <button
            type="button"
            className={styles.news}
            onClick={() => bomb.showNews(told)}
          >
            {newsText(told).title}
          </button>
        </div>
      )}
      <div className={styles.middle}>
        <LookCharacter
          characterKey="astronaut"
          pose="sad"
          className={styles.character}
        />
      </div>
      <h1>انقفلت عليك لبكرة</h1>
      <p className={styles.under}>انفجرت عندك اليوم. ترجع لك بعد 12 الليل</p>
      <MiniLink />
      <RegionTable board={bomb.board} place={bomb.place} />
    </section>
  );
}

/** Switched off from Admin. */
export function OffScreen() {
  return (
    <section className={styles.screen}>
      <div className={styles.middle}>
        <LookCharacter
          characterKey="astronaut"
          pose="stand"
          className={styles.character}
        />
      </div>
      <h1>القنبلة ترتاح الحين</h1>
      <p className={styles.under}>ارجع لها بعدين، والحين العب ضد خويك</p>
      <MiniLink />
    </section>
  );
}

/** No answer, or one too slow. */
export function DownScreen({ onRetry }: { onRetry: () => void }) {
  return (
    <section className={styles.screen}>
      <div className={styles.middle}>
        <div className={styles.bomb}>
          <BombMark className={cn("size-full", styles.sway)} />
        </div>
      </div>
      <h1>القنبلة علقت في الطريق</h1>
      <p className={styles.under}>يمكن نتك بطيء أو عندنا زحمة</p>
      <MiniLink />
      <button type="button" className={styles.quiet} onClick={onRetry}>
        جرّب مرة ثانية
      </button>
    </section>
  );
}
