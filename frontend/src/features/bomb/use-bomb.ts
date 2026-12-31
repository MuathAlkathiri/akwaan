"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  bombApi,
  bombCode,
  countBomb,
  guessPlace,
  seenNews,
  type Board,
  type Me,
  type Offer,
  type RegionPlace,
  type Signed,
  type ThrowState,
  type Turn,
  type Verdict,
} from "./bomb.api";
import {
  keepPlace,
  keepThrow,
  keptPlace,
  keptThrow,
  type Followed,
} from "./phone";
import { isPlace, type Place } from "./regions";

/** What the page shows. The server decides; this only follows it. */
export type View =
  /** `offer` is null while it is still on its way: the bomb drops anyway. */
  | { at: "arrived"; offer: Offer | null }
  | { at: "turn"; turn: Turn; secondsLeft: number | null }
  | { at: "throw"; turnId: string; count: number; place: RegionPlace | null }
  | { at: "follow"; followed: Followed; state: ThrowState }
  | { at: "news"; state: ThrowState }
  | {
      at: "blew-up";
      turnId: string;
      count: number;
      place: RegionPlace | null;
    }
  | { at: "locked" }
  | { at: "off" }
  | { at: "down" };

/** Whether a followed throw can still change. */
export const isOver = ({ state, bomb }: ThrowState) =>
  state === "expired" || bomb.blewUp;

export function useBomb() {
  const [view, setView] = useState<View>({ at: "arrived", offer: null });
  const [board, setBoard] = useState<Board | null>(null);
  const [place, setPlace] = useState<Place>(null);
  const [placeFixed, setPlaceFixed] = useState(false);
  const [news, setNews] = useState<ThrowState[]>([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  /** A visitor who presses before the bomb's papers arrive has still pressed. */
  const pressed = useRef(false);
  const placeNow = useRef<Place>(null);
  const working = useRef(false);
  /** A friend's token, until the server has answered for it once. */
  const link = useRef<string>();

  const settlePlace = useCallback((next: Place) => {
    placeNow.current = next;
    setPlace(next);
  }, []);

  const refreshBoard = useCallback(() => {
    void bombApi.board().then(setBoard, () => undefined);
  }, []);

  const failed = useCallback((cause: unknown) => {
    pressed.current = false;
    const code = bombCode(cause);
    if (code === "BOMB_OFF") setView({ at: "off" });
    else if (code === "BOMB_LOCKED") setView({ at: "locked" });
    else setView({ at: "down" });
  }, []);

  /** One bomb for this phone: a friend's when the link still holds one. */
  const ask = useCallback(async () => {
    const offer = await bombApi.offer(link.current);
    link.current = undefined;
    setView({ at: "arrived", offer });
    return offer;
  }, []);

  const take = useCallback(async (offer: Offer) => {
    let turn: Turn;
    try {
      turn = await bombApi.catch(offer.offerId, placeNow.current);
    } catch (cause) {
      if (bombCode(cause) !== "BOMB_OFFER_GONE") throw cause;
      // Looked at for too long, so it went to somebody else: here is another.
      const other = await bombApi.offer();
      turn = await bombApi.catch(other.offerId, placeNow.current);
    }
    setPlaceFixed(true);
    setView({ at: "turn", turn, secondsLeft: null });
  }, []);

  const resume = useCallback((open: NonNullable<Me["openTurn"]>) => {
    const { turnId, count, question, secondsLeft } = open;
    if (open.stage === "throwing" || !question)
      setView({ at: "throw", turnId, count, place: null });
    else
      setView({
        at: "turn",
        turn: { turnId, count, question },
        secondsLeft: open.stage === "answering" ? (secondsLeft ?? 0) : null,
      });
  }, []);

  /** From nothing: where this phone stands, then a bomb. */
  const arrive = useCallback(async () => {
    setView({ at: "arrived", offer: null });
    setNotice(null);
    refreshBoard();
    try {
      const me = await bombApi.me();
      setNews(me.news);
      setPlaceFixed(me.regionFixed);
      if (me.regionFixed || (me.region && !placeNow.current))
        settlePlace(me.region);
      if (me.openTurn) return resume(me.openTurn);
      const followed = keptThrow();
      if (followed && !link.current) {
        const state = await bombApi.thrown(followed.throwId).catch(() => null);
        if (state && !isOver(state))
          return setView({ at: "follow", followed, state });
        keepThrow(null);
      }
      if (me.lockedUntil && Date.parse(me.lockedUntil) > Date.now())
        return setView({ at: "locked" });
      const offer = await ask();
      if (pressed.current) await take(offer);
    } catch (cause) {
      failed(cause);
    } finally {
      pressed.current = false;
      setBusy(false);
    }
  }, [ask, failed, refreshBoard, resume, settlePlace, take]);

  const opened = useRef(false);
  useEffect(() => {
    if (opened.current) return;
    opened.current = true;
    link.current =
      new URLSearchParams(window.location.search).get("from") ?? undefined;
    countBomb(link.current ? "link-open" : "open");
    settlePlace(keptPlace());
    if (!placeNow.current)
      void guessPlace().then((guess) => {
        if (!placeNow.current && isPlace(guess)) settlePlace(guess);
      });
    void arrive();
  }, [arrive, settlePlace]);

  /** One request at a time, however often a button is pressed. */
  const once = useCallback(
    async (work: () => Promise<void>, onError = failed) => {
      if (working.current) return;
      working.current = true;
      setBusy(true);
      setNotice(null);
      try {
        await work();
      } catch (cause) {
        onError(cause);
      } finally {
        working.current = false;
        setBusy(false);
      }
    },
    [failed],
  );

  const grab = () => {
    if (view.at !== "arrived") return;
    const { offer } = view;
    // What was read on this screen is not told again.
    seenNews(news.map((item) => item.throwId));
    setNews([]);
    if (!offer) {
      pressed.current = true;
      setBusy(true);
      return;
    }
    void once(
      () => take(offer),
      (cause) => {
        if (bombCode(cause) === "BOMB_BUSY")
          setNotice("فيه زحمة، جرّب بعد شوي");
        else failed(cause);
      },
    );
  };

  /** The turn's end, after the page has shown it. */
  const settle = useCallback(
    (turnId: string, verdict: Verdict) => {
      const { count, regionPlace: moved } = verdict;
      setView(
        verdict.outcome === "survived"
          ? { at: "throw", turnId, count, place: moved }
          : { at: "blew-up", turnId, count, place: moved },
      );
      refreshBoard();
    },
    [refreshBoard],
  );

  const throwIt = (name?: string) => {
    if (view.at !== "throw") return;
    const { turnId, count } = view;
    void once(
      async () => {
        const { throwId, link } = await bombApi.throwTo(
          turnId,
          name ? { to: "friend", name } : { to: "stranger" },
        );
        const followed = { throwId, link, name: name ?? "", count };
        keepThrow(followed);
        setView({
          at: "follow",
          followed,
          state: {
            throwId,
            to: name ? "friend" : "stranger",
            state: "waiting",
            target: null,
            hops: [],
            bomb: { count, blewUp: false },
            canName: false,
          },
        });
      },
      (cause) => {
        const code = bombCode(cause);
        if (code === "BOMB_NAME_REFUSED") setNotice("اكتب اسم ثاني");
        else if (code === "BOMB_TURN_OVER")
          // It waited too long and left by itself, to a stranger.
          void arrive();
        else if (code === "BOMB_OFF") failed(cause);
        else setNotice("ما وصلت. جرّب مرة ثانية");
      },
    );
  };

  /** «اعترف» and «أنا رميتها». Resolves to what went wrong, in words. */
  const sign = async (
    which: { turnId: string } | { throwId: string },
    name: string,
  ): Promise<Signed | string> => {
    try {
      const signed =
        "turnId" in which
          ? await bombApi.confess(which.turnId, name)
          : await bombApi.sign(which.throwId, name);
      refreshBoard();
      return signed;
    } catch (cause) {
      return bombCode(cause) === "BOMB_NAME_REFUSED"
        ? "اكتب اسم ثاني"
        : "ما وصل اسمك. جرّب مرة ثانية";
    }
  };

  const follow = useCallback((state: ThrowState) => {
    setView((now) => (now.at === "follow" ? { ...now, state } : now));
  }, []);

  const showNews = useCallback((state: ThrowState) => {
    seenNews([state.throwId]);
    setNews((all) => all.filter((item) => item.throwId !== state.throwId));
    keepThrow(null);
    setView({ at: "news", state });
  }, []);

  return {
    view,
    board,
    news,
    busy,
    notice,
    place,
    placeFixed,
    choosePlace: (next: Exclude<Place, null>) => {
      keepPlace(next);
      settlePlace(next);
    },
    grab,
    settle,
    throwIt,
    sign,
    follow,
    showNews,
    failed,
    /** Another bomb. A throw still in the air is told on the next visit. */
    another: () => {
      keepThrow(null);
      void arrive();
    },
    retry: () => void arrive(),
  };
}
