"use client";

import { useState } from "react";
import { LookCharacter } from "@/components/look/look-character";
import type { RegionPlace } from "../bomb.api";
import { movedLine } from "../copy";
import { openSound } from "../sound";
import styles from "../bomb.module.css";
import { Line, NameForm, type Bomb } from "./parts";

/** Survived: on a friend, or on whoever comes next. */
export function ThrowScreen({
  bomb,
  count,
  moved,
}: {
  bomb: Bomb;
  count: number;
  moved: RegionPlace | null;
}) {
  const [friend, setFriend] = useState(false);
  const change = movedLine(moved);
  return (
    <section className={styles.screen}>
      <div className={styles.middle}>
        <LookCharacter
          characterKey="astronaut"
          pose="cheer"
          className={styles.character}
        />
      </div>
      <h1>نجيت</h1>
      <p className={styles.under}>
        <Line>{`رقمك ${count}`}</Line>
        {change && (
          <>
            <br />
            <Line>{change}</Line>
          </>
        )}
      </p>
      {friend ? (
        <>
          <p className={styles.under}>اكتب اسمك عشان يعرف مين رماها</p>
          <NameForm
            label="ارمها"
            autoFocus
            busy={bomb.busy}
            error={bomb.notice}
            onName={(name) => {
              openSound();
              bomb.throwIt(name);
            }}
          />
          <button
            type="button"
            className={styles.quiet}
            onClick={() => setFriend(false)}
          >
            رجوع
          </button>
        </>
      ) : (
        <>
          {bomb.notice && (
            <p role="alert" className={styles.notice}>
              {bomb.notice}
            </p>
          )}
          <button
            type="button"
            className={styles.go}
            onClick={() => setFriend(true)}
          >
            ارمها على خويك
          </button>
          <button
            type="button"
            className={styles.second}
            aria-busy={bomb.busy}
            onClick={() => {
              openSound();
              bomb.throwIt();
            }}
          >
            ارمها على غريب
          </button>
        </>
      )}
    </section>
  );
}
