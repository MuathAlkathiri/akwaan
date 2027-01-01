"use client";

import { useEffect, useRef, useState } from "react";
import NotFound from "@/app/not-found";
import { LookStage } from "@/components/look/look-stage";
import { AkwaanLoader } from "@/components/akwaan/akwaan-loader";
import { VoiceMimicRecorder } from "@/features/live-game-session/components/voice-mimic-recorder";
import {
  QuestionButton,
  QuestionFrame,
  QuestionLine,
  QuestionPair,
  QuestionSheet,
  QuestionStage,
  QuestionTitle,
  QuestionTray,
} from "@/features/live-game-session/match/components/stage/question-frame";
import { copyToClipboard, shareOrCopy } from "@/lib/share";
import { QuestionTest } from "./question-test";
import { describePhone, resultText, verdict, type ResultLine } from "./results";
import { useSongTest } from "./song-test";
import {
  roomLink,
  useVoiceTest,
  type Ask,
  type QuestionWay,
  type SongWay,
} from "./use-voice-test";
import styles from "./voice-test.module.css";

const QUESTION_NAMES: Record<QuestionWay, string> = {
  0: "سؤال بدون مكالمة",
  1: "سؤال بالطريقة 1",
  2: "سؤال بالطريقة 2",
};
const SONG_NAMES: Record<SongWay, string> = {
  alone: "أغنية بدون مكالمة",
  quiet: "أغنية والمكالمة ساكتة",
  open: "أغنية والمكالمة مفتوحة",
  released: "أغنية والمايك مقفول",
};
const RECORD_NAME = "التسجيل";

/** Three others at most; their players wait here for the tap that opens them. */
const SPEAKERS = [0, 1, 2];

/**
 * `/voice-test`: a throwaway page to learn how real phones treat an open call
 * beside the bomb's listening, a song and a recording. Nothing of it is sent or
 * kept anywhere.
 */
export function VoiceTestPage() {
  const test = useVoiceTest();
  const song = useSongTest();
  const [menu, setMenu] = useState<"question" | "song" | "result">();
  const questions = useRef(0);
  const speakers = useRef<(HTMLAudioElement | null)[]>([]);
  const [silenced, setSilenced] = useState(false);

  const { view, doing, note } = test;
  const quiet = Boolean(
    doing && !(doing.kind === "song" && doing.way === "open"),
  );
  // With the microphone let go, the call plays nothing either.
  const closed =
    (doing?.kind === "question" && doing.way === 2) ||
    (doing?.kind === "song" && doing.way === "released");

  const listen = (element: HTMLAudioElement) =>
    void element.play().then(
      () => setSilenced(false),
      (error: Error) => {
        // Paused or given another voice meanwhile: not a refusal.
        if (error.name !== "NotAllowedError") return;
        setSilenced(true);
        note({ step: "سماع صوتهم", ok: false, note: error.name });
      },
    );
  const listenRef = useRef(listen);
  listenRef.current = listen;
  const sounds = view.phones.map(({ sound }) => sound);
  useEffect(() => {
    SPEAKERS.forEach((index) => {
      const element = speakers.current[index];
      if (!element) return;
      const sound = sounds[index] ?? null;
      if (element.srcObject !== sound) element.srcObject = sound;
      element.muted = quiet;
      if (closed) element.pause();
      else if (sound && element.paused) listenRef.current(element);
    });
    // The streams themselves, not the list made for this render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quiet, closed, ...SPEAKERS.map((index) => sounds[index])]);

  const enter = () => {
    // Inside the tap: a phone that refuses its microphone may still sound.
    for (const element of speakers.current) void element?.play().catch(() => {});
    void test.enter();
  };
  const askQuestion = (way: QuestionWay) => {
    setMenu(undefined);
    questions.current += 1;
    test.begin({ kind: "question", way, number: questions.current });
  };
  const playSong = (way: SongWay) => {
    setMenu(undefined);
    test.begin({ kind: "song", way });
    void song.play().then((report) => test.finish(SONG_NAMES[way], report));
  };

  if (view.link === "off") return <NotFound />;
  const waiting = !test.room && view.link === "connecting";

  return (
    <div dir="rtl" className={styles.page} data-testid="voice-test">
      {SPEAKERS.map((index) => (
        <audio
          key={index}
          playsInline
          ref={(element) => {
            speakers.current[index] = element;
          }}
        />
      ))}
      {song.player}
      {waiting ? (
        <LookStage className="grid flex-1 place-items-center">
          <AkwaanLoader />
        </LookStage>
      ) : (
        <QuestionFrame>
          {doing?.kind === "question" ? (
            <QuestionTest
              key={doing.number}
              number={doing.number}
              title={QUESTION_NAMES[doing.way]}
              onDone={({ ok, note: said }) =>
                void test.finish(QUESTION_NAMES[doing.way], {
                  ok,
                  note: `السؤال رقم ${doing.number}، ${said}`,
                })
              }
            />
          ) : doing?.kind === "song" ? (
            <Plain title="اسمع الأغنية" line={SONG_NAMES[doing.way]}>
              <QuestionButton tone="ghost" onClick={song.stop}>
                وقّفها
              </QuestionButton>
            </Plain>
          ) : doing?.kind === "record" ? (
            <VoiceMimicRecorder
              clipKind="sound-effect"
              briefShown
              maxRecordSeconds={3}
              title="سجّل 3 ثواني، وتبقى في جوالك"
              onSubmit={({ audioBase64, mimeType, durationMs, skip }) =>
                void test.finish(
                  RECORD_NAME,
                  skip || !audioBase64
                    ? { ok: false, note: "انتهى بدون تسجيل" }
                    : {
                        ok: true,
                        note: `${mimeType}، ${durationMs} ms، ${Math.round((audioBase64.length * 3) / 4096)} KB`,
                      },
                )
              }
            />
          ) : test.ask ? (
            <AskScreen ask={test.ask} onAnswer={test.answer} />
          ) : menu === "result" ? (
            <ResultScreen lines={test.lines} onBack={() => setMenu(undefined)} />
          ) : menu === "question" ? (
            <Plain title="وقت السؤال، وش نسوي بالمكالمة؟">
              <QuestionButton
                note="المايك يبقى مفتوح"
                onClick={() => askQuestion(1)}
              >
                الطريقة 1
              </QuestionButton>
              <QuestionButton
                note="نقفل المايك ونرجّعه بعد الجواب"
                onClick={() => askQuestion(2)}
              >
                الطريقة 2
              </QuestionButton>
              <Back onClick={() => setMenu(undefined)} />
            </Plain>
          ) : menu === "song" ? (
            <Plain title="وقت الأغنية، وش نسوي بالمكالمة؟">
              <QuestionButton onClick={() => playSong("quiet")}>
                نسكّتها
              </QuestionButton>
              <QuestionButton onClick={() => playSong("open")}>
                نخليها مفتوحة
              </QuestionButton>
              <QuestionButton onClick={() => playSong("released")}>
                نقفل المايك
              </QuestionButton>
              <Back onClick={() => setMenu(undefined)} />
            </Plain>
          ) : !test.room ? (
            <Plain
              title="اختبار الصوت"
              line={
                test.refused === "FULL"
                  ? "الغرفة مليانة: 4 جوالات بالكثير"
                  : test.refused || view.link === "down"
                    ? "ما وصلنا للغرفة، جرّب بعد شوي"
                    : "جرّبوا السؤال والأغنية قبل ما تدخلون"
              }
            >
              <QuestionButton
                disabled={test.entering || view.link !== "ready"}
                onClick={enter}
              >
                ادخل
              </QuestionButton>
              <QuestionPair>
                <QuestionButton
                  tone="ghost"
                  disabled={test.entering}
                  onClick={() => askQuestion(0)}
                >
                  سؤال
                </QuestionButton>
                <QuestionButton
                  tone="ghost"
                  disabled={test.entering}
                  onClick={() => playSong("alone")}
                >
                  أغنية
                </QuestionButton>
              </QuestionPair>
              {test.lines.length > 0 && (
                <QuestionButton tone="ghost" onClick={() => setMenu("result")}>
                  النتيجة
                </QuestionButton>
              )}
            </Plain>
          ) : (
            <Room
              test={test}
              room={test.room}
              silenced={silenced}
              onSound={() =>
                speakers.current.forEach(
                  (element) => element?.srcObject && listen(element),
                )
              }
              onMenu={setMenu}
            />
          )}
        </QuestionFrame>
      )}
    </div>
  );
}

function Plain({
  title,
  line,
  children,
}: {
  title: string;
  line?: string;
  children: React.ReactNode;
}) {
  return (
    <>
      <QuestionStage>
        <QuestionTitle main>{title}</QuestionTitle>
        {line && <QuestionLine>{line}</QuestionLine>}
      </QuestionStage>
      <QuestionSheet tray={<QuestionTray>{children}</QuestionTray>} />
    </>
  );
}

const Back = ({ onClick }: { onClick: () => void }) => (
  <QuestionButton tone="ghost" onClick={onClick}>
    رجوع
  </QuestionButton>
);

function Room({
  test,
  room,
  silenced,
  onSound,
  onMenu,
}: {
  test: ReturnType<typeof useVoiceTest>;
  room: string;
  silenced: boolean;
  onSound: () => void;
  onMenu: (menu: "question" | "song" | "result") => void;
}) {
  const { view, mic, muted, talking } = test;
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const outcome = await shareOrCopy({
      title: "اختبار الصوت",
      text: "ادخل نجرّب الصوت",
      url: roomLink(room),
    });
    setCopied(outcome === "copied");
  };
  return (
    <>
      <QuestionStage>
        <ul className={styles.phones}>
          <li data-talking={Boolean(talking.me) && !muted}>
            <span>أنت، جوال {view.me}</span>
            <span>
              {mic !== "open"
                ? "بدون مايك"
                : muted
                  ? "مكتوم"
                  : talking.me
                    ? "تتكلم"
                    : "ساكت"}
            </span>
          </li>
          {view.phones.map(({ id, number, state }) => (
            <li
              key={id}
              data-talking={Boolean(talking[id])}
              data-failed={state === "failed"}
            >
              <span>جوال {number}</span>
              <span>
                {state === "failed"
                  ? "ما اتصلوا"
                  : state === "connecting"
                    ? "يتصل"
                    : talking[id]
                      ? "يتكلم"
                      : "ساكت"}
              </span>
            </li>
          ))}
        </ul>
        {view.link === "down" && (
          <QuestionLine>انقطعت الغرفة، نرجّعها</QuestionLine>
        )}
        {view.phones.length < 3 && (
          <QuestionButton tone="ghost" onClick={() => void share()}>
            {copied ? "انتسخ الرابط" : "أرسل الرابط"}
          </QuestionButton>
        )}
      </QuestionStage>
      <QuestionSheet
        tray={
          <QuestionTray>
            {silenced && (
              <QuestionButton tone="white" onClick={onSound}>
                شغّل صوتهم
              </QuestionButton>
            )}
            <QuestionButton
              size="tall"
              tone={muted ? "white" : "gold"}
              disabled={mic !== "open"}
              onClick={test.toggleMute}
            >
              {mic !== "open" ? "المايك مقفول" : muted ? "افتح صوتي" : "اكتم صوتي"}
            </QuestionButton>
            <QuestionPair>
              <QuestionButton tone="ghost" onClick={() => onMenu("question")}>
                جرّب سؤال القنبلة
              </QuestionButton>
              <QuestionButton tone="ghost" onClick={() => onMenu("song")}>
                شغّل أغنية
              </QuestionButton>
            </QuestionPair>
            <QuestionPair>
              <QuestionButton
                tone="ghost"
                onClick={() => test.begin({ kind: "record" })}
              >
                سجّل صوتك
              </QuestionButton>
              <QuestionButton tone="ghost" onClick={() => onMenu("result")}>
                النتيجة
              </QuestionButton>
            </QuestionPair>
          </QuestionTray>
        }
      />
    </>
  );
}

const SOUND_ANSWERS = [
  ["طبيعي", true],
  ["واطي", false],
  ["من سماعة المكالمات", false],
  ["ما أسمع شي", false],
] as const;

function AskScreen({
  ask,
  onAnswer,
}: {
  ask: Ask;
  onAnswer: (said: string, ok: boolean | undefined) => void;
}) {
  const choices: readonly (readonly [string, boolean | undefined])[] =
    ask.about === "away"
      ? [
          ["قفلت الجوال", undefined],
          ["فتحت تطبيق ثاني", undefined],
        ]
      : SOUND_ANSWERS;
  return (
    <Plain
      title={
        ask.about === "away"
          ? "وين كنت؟"
          : ask.about === "song"
            ? "كيف كان صوت الأغنية؟"
            : "كيف صوتهم الحين؟"
      }
      {...(ask.about === "voices" ? { line: "قل لهم شي، واسمع ردهم" } : {})}
    >
      {choices.map(([said, ok]) => (
        <QuestionButton
          key={said}
          tone="ghost"
          onClick={() => onAnswer(said, ok)}
        >
          {said}
        </QuestionButton>
      ))}
    </Plain>
  );
}

function ResultScreen({
  lines,
  onBack,
}: {
  lines: ResultLine[];
  onBack: () => void;
}) {
  const [phone, setPhone] = useState("");
  const [copied, setCopied] = useState<"yes" | "no">();
  useEffect(() => void describePhone().then(setPhone), []);
  const text = resultText(phone, lines);
  return (
    <>
      <QuestionStage>
        <QuestionTitle main>النتيجة</QuestionTitle>
        {copied === "no" ? (
          // A browser that refuses the clipboard: selected, ready to copy.
          <textarea
            readOnly
            aria-label="النتيجة"
            className={styles.copy}
            value={text}
            onFocus={(event) => event.target.select()}
          />
        ) : (
          <ol className={styles.lines}>
            {lines.map((line, index) => (
              <li key={index}>
                <span>{line.step}</span>
                <strong data-ok={line.ok}>{verdict(line)}</strong>
                {line.note && <small>{line.note}</small>}
              </li>
            ))}
          </ol>
        )}
      </QuestionStage>
      <QuestionSheet
        tray={
          <QuestionTray>
            <QuestionButton
              disabled={!phone}
              onClick={() =>
                void copyToClipboard(text).then((done) =>
                  setCopied(done ? "yes" : "no"),
                )
              }
            >
              {copied === "yes" ? "انتسخت" : "نسخ النتيجة"}
            </QuestionButton>
            <Back onClick={onBack} />
          </QuestionTray>
        }
      />
    </>
  );
}
