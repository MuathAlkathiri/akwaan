"use client";

import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import { copyToClipboard, shareOrCopy } from "@/lib/share";
import { isPostId, xReplyUrl } from "@/lib/x-reply";
import { countBomb, type Board, type Signed } from "../bomb.api";
import { NAME_LATE, neededLine, resultText, rowLine } from "../copy";
import { REGIONS, type Place } from "../regions";
import { bombResultPath, type BombResult } from "../result-link";
import type { useBomb } from "../use-bomb";
import styles from "../bomb.module.css";

export type Bomb = ReturnType<typeof useBomb>;

/** A sentence with its numbers in the scores' face, in gold. */
export function Line({ children }: { children: string }) {
  return children.split(/(\d+%?)/).map((part, index) =>
    index % 2 ? (
      <span key={index} className={styles.figure}>
        <span className={styles.number}>{part.replace("%", "")}</span>
        {part.endsWith("%") && "%"}
      </span>
    ) : (
      <Fragment key={index}>{part}</Fragment>
    ),
  );
}

/** Every road ends here: the two-phone game. A plain link, so nothing of the
    next page is fetched before it is asked for. */
export function MiniLink({ beside = false }: { beside?: boolean }) {
  return (
    // eslint-disable-next-line @next/next/no-html-link-for-pages
    <a
      className={beside ? styles.second : styles.go}
      href="/mini"
      onClick={() => countBomb("mini-press")}
    >
      العب ضد خويك
    </a>
  );
}

const pageUrl = () => `${window.location.origin}/bomb`;

/** A reply to the owner's post when there is one, or else the phone's share. */
export function ShareResult({
  outcome,
  count,
  board,
  place,
}: {
  outcome: BombResult["outcome"];
  count: number;
  board: Board | null;
  place: Place;
}) {
  const [said, setSaid] = useState("");
  const row = board?.regions.find((region) => region.key === place);
  const postId = board?.postId;
  if (isPostId(postId)) {
    const region = row?.place ? { key: row.key, place: row.place } : null;
    return (
      // A real link, so the tap itself opens the X app and no phone stops it.
      <a
        className={styles.second}
        href={xReplyUrl(postId, bombResultPath({ outcome, count, region }))}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => countBomb("share")}
      >
        شارك نتيجتك
      </a>
    );
  }
  return (
    <>
      <button
        type="button"
        className={styles.second}
        onClick={async () => {
          countBomb("share");
          const outcomeOfShare = await shareOrCopy({
            title: "قنبلة أكوان",
            text: resultText(outcome, count, row ?? null),
            url: pageUrl(),
          });
          setSaid(
            outcomeOfShare === "copied"
              ? "انتسخت، الصقها لهم"
              : outcomeOfShare === "failed"
                ? "ما قدرنا ننسخها"
                : "",
          );
        }}
      >
        شارك نتيجتك
      </button>
      <p role="status" className={styles.said}>
        {said}
      </p>
    </>
  );
}

export function CopyButton({ text }: { text: string }) {
  const [said, setSaid] = useState("انسخ الرابط");
  return (
    <button
      type="button"
      className={styles.second}
      onClick={async () =>
        setSaid((await copyToClipboard(text)) ? "انتسخ" : "ما قدرنا ننسخه")
      }
    >
      {said}
    </button>
  );
}

const ALLOWED = /[^\p{L}\p{N} ]/gu;

/** One optional name, 14 letters at most. The server has the last word on it. */
export function NameForm({
  label,
  busy = false,
  autoFocus = false,
  error,
  onName,
}: {
  label: string;
  busy?: boolean;
  autoFocus?: boolean;
  error?: string | null;
  onName: (name: string) => void;
}) {
  const [name, setName] = useState("");
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (autoFocus) field.current?.focus();
  }, [autoFocus]);
  return (
    <form
      className={styles.name}
      onSubmit={(event) => {
        event.preventDefault();
        const clean = name.trim();
        if (!clean) return field.current?.focus();
        if (!busy) onName(clean);
      }}
    >
      <div>
        <input
          ref={field}
          value={name}
          maxLength={14}
          autoComplete="off"
          enterKeyHint="done"
          placeholder="اسمك"
          aria-label="اسمك"
          onChange={(event) =>
            setName(event.target.value.replace(ALLOWED, "").slice(0, 14))
          }
        />
        <button type="submit" disabled={busy}>
          {label}
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}

/** «اعترف» or «أنا رميتها», then what everybody now reads. */
export function SignName({
  label,
  said,
  onSign,
}: {
  label: string;
  said: (name: string) => string;
  onSign: (name: string) => Promise<Signed | string>;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [signed, setSigned] = useState<Signed | null>(null);
  if (signed)
    return (
      <p role="status" className={styles.signed}>
        {signed.shown ? said(signed.name) : NAME_LATE}
      </p>
    );
  return (
    <NameForm
      label={label}
      busy={busy}
      error={error}
      onName={async (name) => {
        setBusy(true);
        const result = await onSign(name);
        setBusy(false);
        if (typeof result === "string") setError(result);
        else setSigned(result);
      }}
    />
  );
}

/** «أقوى منطقة اليوم»: real turns only, the visitor's own region marked. */
export function RegionTable({
  board,
  place,
  moved,
}: {
  board: Board | null;
  place: Place;
  moved?: string | null;
}) {
  if (!board) return null;
  const mine = (key: string) => (key === place ? "" : undefined);
  const ranked = board.regions
    .filter((row) => row.place !== null)
    .sort((a, b) => a.place! - b.place!);
  const waiting = board.regions
    .filter((row) => row.place === null && (row.turns > 0 || row.key === place))
    .sort((a, b) => a.needed - b.needed);
  return (
    <section className={styles.table} aria-label="أقوى منطقة اليوم">
      <h2>أقوى منطقة اليوم</h2>
      {moved && (
        <p className={styles.moved}>
          <Line>{moved}</Line>
        </p>
      )}
      {ranked.length > 0 && (
        <ol>
          {ranked.map((row) => (
            <li key={row.key} data-mine={mine(row.key)}>
              <span className={styles.number}>{row.place}</span>
              <b>{REGIONS[row.key]}</b>
              <strong>
                <Line>{`نجا ${row.rate}%`}</Line>
              </strong>
              <small>{rowLine(row)}</small>
            </li>
          ))}
        </ol>
      )}
      {waiting.length > 0 && (
        <ul>
          {waiting.map((row) => (
            <li key={row.key} data-mine={mine(row.key)}>
              <b>{REGIONS[row.key]}</b>
              <small>{neededLine(row.needed)}</small>
            </li>
          ))}
        </ul>
      )}
      {!ranked.length && !waiting.length && (
        <p>ما دخلت الترتيب ولا منطقة للحين</p>
      )}
      {board.yesterdayWinner && (
        <p>{`أقوى منطقة أمس: ${REGIONS[board.yesterdayWinner]}`}</p>
      )}
    </section>
  );
}

/** A sheet over the page: the regions to choose from, or the table. */
export function Sheet({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const before = document.activeElement;
    panel.current?.focus();
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") close.current();
      if (event.key !== "Tab" || !panel.current) return;
      const stops = panel.current.querySelectorAll<HTMLElement>("button");
      const edge = event.shiftKey ? stops[0] : stops[stops.length - 1];
      if (
        document.activeElement === edge ||
        document.activeElement === panel.current
      ) {
        event.preventDefault();
        stops[event.shiftKey ? stops.length - 1 : 0]?.focus();
      }
    };
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("keydown", key);
      if (before instanceof HTMLElement) before.focus();
    };
  }, []);
  return (
    <div className={styles.cover} onClick={onClose}>
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className={styles.sheet}
        onClick={(event) => event.stopPropagation()}
      >
        {children}
        <button type="button" className={styles.quiet} onClick={onClose}>
          رجوع
        </button>
      </div>
    </div>
  );
}

/** What stands under both endings. */
export function Ending({
  bomb,
  outcome,
  count,
  moved,
  again,
  beside = false,
}: {
  bomb: Bomb;
  outcome: "survived" | "blew-up";
  count: number;
  moved?: string | null;
  /** Another bomb: right under the main button, or a quiet link below. */
  again?: "second" | "quiet";
  /** Something else on the screen is the one thing to press. */
  beside?: boolean;
}) {
  const another = again && (
    <button type="button" className={styles[again]} onClick={bomb.another}>
      امسك قنبلة ثانية
    </button>
  );
  return (
    <>
      <MiniLink beside={beside} />
      {again === "second" && another}
      <ShareResult
        outcome={outcome}
        count={count}
        board={bomb.board}
        place={bomb.place}
      />
      {again === "quiet" && another}
      <RegionTable
        board={bomb.board}
        place={bomb.place}
        {...(moved ? { moved } : {})}
      />
    </>
  );
}
