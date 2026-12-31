"use client";

import { ArrivedScreen } from "./screens/arrived-screen";
import {
  BlewUpScreen,
  DownScreen,
  LockedScreen,
  NewsScreen,
  OffScreen,
} from "./screens/end-screens";
import { FollowScreen } from "./screens/follow-screen";
import { ThrowScreen } from "./screens/throw-screen";
import { TurnScreen } from "./screens/turn-screen";
import styles from "./bomb.module.css";
import { useBomb } from "./use-bomb";

/**
 * «قنبلة أكوان»: a bomb drops into the visitor's hands, one question, seven
 * seconds. No account. The server judges and remembers; this page draws it.
 */
export function BombPage() {
  const bomb = useBomb();
  const { view } = bomb;
  return (
    <div className={styles.page} data-bomb-at={view.at}>
      <div className={styles.phone}>
        {view.at === "arrived" ? (
          <ArrivedScreen bomb={bomb} offer={view.offer} />
        ) : view.at === "turn" ? (
          <TurnScreen
            key={view.turn.turnId}
            turn={view.turn}
            secondsLeft={view.secondsLeft}
            onVerdict={(verdict) => bomb.settle(view.turn.turnId, verdict)}
            onFailed={bomb.failed}
          />
        ) : view.at === "throw" ? (
          <ThrowScreen bomb={bomb} count={view.count} moved={view.place} />
        ) : view.at === "follow" ? (
          <FollowScreen
            key={view.followed.throwId}
            bomb={bomb}
            followed={view.followed}
            state={view.state}
          />
        ) : view.at === "news" ? (
          <NewsScreen bomb={bomb} state={view.state} />
        ) : view.at === "blew-up" ? (
          <BlewUpScreen
            bomb={bomb}
            turnId={view.turnId}
            count={view.count}
            moved={view.place}
          />
        ) : view.at === "locked" ? (
          <LockedScreen bomb={bomb} />
        ) : view.at === "off" ? (
          <OffScreen />
        ) : (
          <DownScreen onRetry={bomb.retry} />
        )}
      </div>
    </div>
  );
}
