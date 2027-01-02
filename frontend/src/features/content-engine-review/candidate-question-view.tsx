"use client";

import { Check, X } from "lucide-react";
import { hueColour } from "@/features/live-game-session/closest-colour";
import { TravelCallMap } from "@/features/live-game-session/components/travel-call-map";
import type { CandidateMediaSlot, ReviewCandidate } from "./types";

/**
 * A question as the owner judges it: the text, whatever record its challenge
 * plays from, and the answer. Shared by the batch screen and the inbox, so a
 * challenge shows the same thing wherever it is decided.
 */

export const gameplaySlot = (candidate: ReviewCandidate): CandidateMediaSlot | undefined =>
  (candidate.mediaPlan ?? []).find((slot) => slot.purpose === "gameplay" && slot.required);

export const pictureOf = (candidate: ReviewCandidate): string | null => {
  const slot = gameplaySlot(candidate);
  const url = slot?.status === "resolved" ? slot.asset?.url?.trim() : "";
  return url || candidate.draft?.media?.assets?.[0]?.url || null;
};

/** A sound slot (D-129 / D-130): its clip plays where a picture would show. */
export const isAudioSlot = (
  slot: CandidateMediaSlot | undefined,
  candidate?: ReviewCandidate,
): boolean =>
  Boolean(
    (slot &&
      (slot.slotKey === "item-audio" ||
        slot.slotKey === "song-audio" ||
        (slot.suggestions ?? []).some((suggestion) => suggestion.mediaType === "audio") ||
        /^audio\//.test(slot.asset?.mimetype ?? "") ||
        /\.(wav|mp3|ogg)(\?|$)/i.test(slot.asset?.url ?? ""))) ||
      candidate?.draft?.media?.type === "audio",
  );

type ClosestSliderMeta = {
  mode?: string;
  clipKind?: string;
  characterOrSource?: string;
  referenceTranscript?: string;
};

const closestSliderOf = (candidate: ReviewCandidate): ClosestSliderMeta | undefined =>
  (candidate.draft?.mechanicPayload as { closestSlider?: ClosestSliderMeta } | undefined)
    ?.closestSlider;

/** من أول نغمة's pre-auction clue as the game shows it: «الفنان: محمد عبده». */
function firstNoteClueOf(candidate: ReviewCandidate): string | null {
  const payload = candidate.draft?.mechanicPayload as
    | { variant?: string; contextualClue?: { ar?: string }; clueLabel?: { ar?: string } }
    | undefined;
  const clue = payload?.variant === "first-note" ? payload.contextualClue?.ar?.trim() : "";
  if (!clue) return null;
  return `${payload?.clueLabel?.ar ?? "التلميح"}: ${clue}`;
}

/**
 * أفضل 5: the card as the reviewer judges it — what is ranked and by what
 * source, the five ranked entries in order and the five traps.
 */
type Top5View = {
  rankingBasis: string;
  sourceLabel: string;
  sourceUrl: string | null;
  asOfDate?: string;
  ranked: Array<{ id: string; label: string; rank: number }>;
  traps: Array<{ id: string; label: string }>;
};

function top5CardOf(candidate: ReviewCandidate): Top5View | null {
  const payload = candidate.draft?.mechanicPayload as
    | {
        variant?: string;
        rankingBasis?: string;
        sourceLabel?: string;
        sourceUrl?: string;
        asOfDate?: string;
        entries?: Array<{ id?: string; label?: string; rank?: number | null }>;
      }
    | undefined;
  if (payload?.variant !== "keep-or-give" || !Array.isArray(payload.entries)) return null;
  const entries = payload.entries.map((entry, index) => ({
    id: entry.id ?? `entry-${index}`,
    label: entry.label?.trim() || "—",
    rank: typeof entry.rank === "number" ? entry.rank : null,
  }));
  return {
    rankingBasis: payload.rankingBasis?.trim() || "—",
    sourceLabel: payload.sourceLabel?.trim() || "—",
    sourceUrl: payload.sourceUrl && /^https:\/\//.test(payload.sourceUrl) ? payload.sourceUrl : null,
    asOfDate: payload.asOfDate?.trim() || undefined,
    ranked: entries
      .filter((entry): entry is { id: string; label: string; rank: number } => entry.rank !== null)
      .sort((a, b) => a.rank - b.rank),
    traps: entries.filter((entry) => entry.rank === null).map(({ id, label }) => ({ id, label })),
  };
}

/**
 * لا تحرقها: the dish as the reviewer judges it — name, picture, and either
 * the eight cards or, for a typed dish, every true core ingredient as pantry
 * keys (all of them correct) plus the keys named in the dish title.
 */
type DishView = {
  dishName: string;
  dishNote?: string;
  cards: Array<{ localId: string; label: string; correct: boolean }>;
  /** Present only for a typed dish (`inputMode: "typed"`). */
  typed?: { ingredientKeys: string[]; nameKeys: string[]; extraKeys: string[] };
};

const stringList = (raw: unknown): string[] =>
  Array.isArray(raw)
    ? raw.filter((key): key is string => typeof key === "string" && key.trim() !== "").map((key) => key.trim())
    : [];

function laTahriqhaDishOf(candidate: ReviewCandidate): DishView | null {
  const payload = candidate.draft?.mechanicPayload as
    | {
        variant?: string;
        dishName?: { ar?: string };
        dishNote?: { ar?: string };
        inputMode?: string;
        ingredientKeys?: unknown;
        nameKeys?: unknown;
        extraKeys?: unknown;
        ingredients?: Array<{ localId?: string; label?: { ar?: string }; correct?: boolean }>;
      }
    | undefined;
  if (payload?.variant !== "la-tahriqha") return null;
  const typed = payload.inputMode === "typed";
  return {
    dishName: payload.dishName?.ar?.trim() || "—",
    dishNote: payload.dishNote?.ar?.trim() || undefined,
    cards: typed
      ? []
      : (payload.ingredients ?? []).map((card, index) => ({
          localId: card.localId ?? `card-${index}`,
          label: card.label?.ar?.trim() || "—",
          correct: card.correct === true,
        })),
    ...(typed
      ? {
          typed: {
            ingredientKeys: stringList(payload.ingredientKeys),
            nameKeys: stringList(payload.nameKeys),
            extraKeys: stringList(payload.extraKeys),
          },
        }
      : {}),
  };
}

/**
 * خمّن المخفي: the animal's record as the reviewer judges it — one value per
 * column, each beside the source it was read from. The labels are the table's
 * (backend `qassa-athar-columns.ts`); an id this list does not know is shown
 * as it came, so a new column or value is never hidden.
 */
const QASSA_ATHAR_COLUMN_LABELS: Record<string, string> = {
  class: "الفئة",
  diet: "الأكل",
  habitat: "البيئة",
  weightKg: "الوزن",
  legs: "الأرجل",
};
const QASSA_ATHAR_VALUE_LABELS: Record<string, string> = {
  mammal: "ثدييات",
  bird: "طيور",
  reptile: "زواحف",
  amphibian: "برمائيات",
  fish: "أسماك",
  insect: "حشرات",
  arachnid: "عناكب وعقارب",
  invertebrate: "بدون عظم",
  carnivore: "ياكل لحم",
  herbivore: "ياكل نبات",
  omnivore: "ياكل لحم ونبات",
  savanna: "سهول أفريقيا",
  desert: "صحراء",
  forest: "غابة",
  mountains: "جبال",
  polar: "مناطق ثلجية",
  sea: "بحر",
  freshwater: "أنهار وبحيرات",
};

type AnimalView = {
  animalId: string;
  rows: Array<{ key: string; label: string; value: string; source: string | null }>;
};

function qassaAtharAnimalOf(candidate: ReviewCandidate): AnimalView | null {
  const payload = candidate.draft?.mechanicPayload as
    | {
        variant?: string;
        animalId?: string;
        values?: Record<string, string | number>;
        sources?: Record<string, string>;
      }
    | undefined;
  if (payload?.variant !== "qassa-athar-animal") return null;
  const values = payload.values ?? {};
  const keys = [
    ...Object.keys(QASSA_ATHAR_COLUMN_LABELS),
    ...Object.keys(values).filter((key) => !(key in QASSA_ATHAR_COLUMN_LABELS)),
  ];
  return {
    animalId: payload.animalId ?? "—",
    rows: keys.map((key) => {
      const raw = values[key];
      const value =
        raw === undefined
          ? "—"
          : key === "weightKg"
            ? `${raw} كجم`
            : typeof raw === "string"
              ? (QASSA_ATHAR_VALUE_LABELS[raw] ?? raw)
              : String(raw);
      const source = payload.sources?.[key];
      return {
        key,
        label: QASSA_ATHAR_COLUMN_LABELS[key] ?? key,
        value,
        source: typeof source === "string" && /^https:\/\//.test(source) ? source : null,
      };
    }),
  };
}

/**
 * رسالة من المسافر: everything the players will meet, and the point or the
 * country on the game's own map, since the owner cannot be asked to know where
 * a place is.
 */
type PlaceView = {
  name: string;
  mapKey: string;
  at: { lat: number; lng: number } | { country: string } | null;
  /** What the photo of a country shows. */
  sight: string | null;
  forbidden: Array<{ label: string; others: string[] }>;
  /** Each with its own page when it was written by hand. */
  clues: Array<{ text: string; source: string | null }>;
  article: string | null;
  licence: string | null;
  readableText: string | null;
  /** A photo is attached and nothing says whose it is (a reviewer's upload). */
  licenceMissing: boolean;
};

const httpsOnly = (url: string | undefined) =>
  url && /^https:\/\//.test(url) ? url : null;

function travelCallPlaceOf(candidate: ReviewCandidate): PlaceView | null {
  const payload = candidate.draft?.mechanicPayload as
    | {
        variant?: string;
        mapKey?: string;
        answer?: string;
        placeName?: { ar?: string };
        country?: { ar?: string };
        countryIso3?: string;
        sight?: { ar?: string };
        lat?: number;
        lng?: number;
        forbidden?: Array<{ label?: string; forms?: string[] }>;
        clues?: Array<{ ar?: string }>;
        clueSources?: string[];
      }
    | undefined;
  if (payload?.variant !== "travel-call") return null;
  const { lat, lng, countryIso3, clues = [], clueSources = [] } = payload;
  const wholeCountry = payload.answer === "country";
  const ownSources = clues.length > 0 && clueSources.length === clues.length;
  const slot = gameplaySlot(candidate);
  const licence = slot?.provenance?.licenceNote?.trim() || null;
  const article = candidate.authoring?.travelCallPlace?.article;
  return {
    name:
      [payload.placeName?.ar, wholeCountry ? undefined : payload.country?.ar]
        .filter(Boolean)
        .join("، ") || "—",
    mapKey: payload.mapKey ?? "",
    at: wholeCountry
      ? countryIso3
        ? { country: countryIso3 }
        : null
      : typeof lat === "number" && typeof lng === "number"
        ? { lat, lng }
        : null,
    sight: payload.sight?.ar?.trim() || null,
    forbidden: (payload.forbidden ?? []).map(({ label = "—", forms = [] }) => ({
      label,
      others: forms.filter((form) => form !== label),
    })),
    clues: clues.map((clue, index) => ({
      text: clue.ar?.trim() || "—",
      source: (ownSources && httpsOnly(clueSources[index])) || null,
    })),
    article: ownSources ? null : httpsOnly(article),
    licence,
    licenceMissing: Boolean(slot?.asset?.url) && !licence,
    readableText: slot?.visualCheck?.readableText?.trim() || null,
  };
}

interface FilmView {
  clues: { points: number; text: string; source: string | null; quote: string | null }[];
  /** What else is right, after the title. */
  others: string[];
  weak: string[];
}

/** What the engine's blind player found weak; the question still passed. */
const FILM_NOTES: Record<string, string> = {
  LAQATHA_LATE: "ما انعرف الفيلم إلا بعد الدليل الأخير",
  LAQATHA_ORDER: "فيه دليل أسهل من اللي بعده",
  LAQATHA_UNCLEAR: "فيه دليل مو واضح",
};

/** القطها: the five clues as they come up, and every title that is right. */
function laqathaFilmOf(candidate: ReviewCandidate): FilmView | null {
  const payload = candidate.draft?.mechanicPayload as
    | { variant?: string; clues?: Array<{ order?: number; value?: number; text?: { ar?: string } }> }
    | undefined;
  if (payload?.variant !== "laqatha") return null;
  const stamp = candidate.authoring?.laqathaFilm;
  return {
    clues: [...(payload.clues ?? [])]
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
      .map((clue, index) => {
        const text = clue.text?.ar?.trim() || "—";
        const proof = stamp?.clues?.[index];
        // A clue rewritten by hand is no longer what the page was read for.
        const proved = proof?.text === text;
        return {
          points: clue.value ?? 0,
          text,
          source: (proved && httpsOnly(proof.source)) || null,
          quote: (proved && proof.quote) || null,
        };
      }),
    others: candidate.draft?.answerPayload?.acceptedAnswers?.slice(1) ?? [],
    weak: (stamp?.notes ?? []).map(({ code }) => FILM_NOTES[code] ?? code),
  };
}

export function answerOf(candidate: ReviewCandidate): string {
  const payload = candidate.draft?.answerPayload;
  if (!payload) return "—";
  const dish = laTahriqhaDishOf(candidate);
  if (dish?.typed) return `${dish.typed.ingredientKeys.length} مكوّن صحيح`;
  if (dish) {
    const correct = dish.cards.filter((card) => card.correct).length;
    return `${correct} صحيحة · ${dish.cards.length - correct} فخ`;
  }
  const place = travelCallPlaceOf(candidate);
  if (place) return place.name;
  if (laqathaFilmOf(candidate)) return payload.acceptedAnswers?.[0] ?? "—";
  const top5 = top5CardOf(candidate);
  if (top5) return `${top5.ranked.length} مرتبة · ${top5.traps.length} فخ`;
  if (payload.acceptedAnswers?.length) return payload.acceptedAnswers.join(" · ");
  if (payload.options?.length) {
    const right = payload.options.find((option) => option.id === payload.correctOptionId);
    return right?.label?.ar ?? "—";
  }
  const slider = closestSliderOf(candidate);
  if (slider?.mode === "colour-hue" && typeof payload.correctValue === "number") {
    // The swatch beside it is the answer; the degrees are for the reviewer.
    return `تذكّر اللون · ${payload.correctValue}°`;
  }
  if (slider?.mode === "voice-mimic") {
    const kind = slider.clipKind === "sound-effect" ? "صوت/صرخة" : "كلام/جملة";
    const meta = [slider.characterOrSource, slider.referenceTranscript].filter(Boolean).join(" — ");
    return meta ? `تقليد الصوت (${kind}): ${meta}` : `تقليد الصوت (${kind})`;
  }
  if (typeof payload.correctValue === "number") return String(payload.correctValue);
  return "—";
}

/** A question generated for this Scope before and never approved. The screen
 *  reports it as a warning rather than a blocker, so the card has to say it
 *  outright or the repeat goes through unnoticed — which is how the same
 *  Jürgen Klopp question reached two batches running. */
const isRepeat = (candidate: ReviewCandidate): boolean =>
  (candidate.findings ?? []).some(
    (finding) => finding.code === "REPEAT_OF_UNAPPROVED_CANDIDATE",
  );

/** Where the facts of this question were read: safe links only, one per address. */
export function sourcesOf(
  candidate: ReviewCandidate,
): { name: string; url: string; excerpt: string | null }[] {
  const claims = (
    candidate.factVerification as {
      claims?: Array<{
        evidence?: Array<{ sourceName?: string; url?: string; excerpt?: string | null }>;
      }>;
    } | null
  )?.claims;
  const sources = new Map<string, { name: string; url: string; excerpt: string | null }>();
  for (const { evidence } of Array.isArray(claims) ? claims : []) {
    for (const { sourceName, url, excerpt } of Array.isArray(evidence) ? evidence : []) {
      const address = url?.trim() ?? "";
      if (!/^https:\/\//i.test(address) || sources.has(address)) continue;
      sources.set(address, {
        name: sourceName?.trim() || address.split("/")[2],
        url: address,
        excerpt: excerpt?.trim() || null,
      });
    }
  }
  return [...sources.values()];
}

export function CandidateQuestionView({
  candidate,
  showOptions = false,
}: {
  candidate: ReviewCandidate;
  /** List every option of a multiple-choice question, not the right one alone. */
  showOptions?: boolean;
}) {
  const slider = closestSliderOf(candidate);
  const colourHue =
    slider?.mode === "colour-hue" &&
    typeof candidate.draft?.answerPayload?.correctValue === "number"
      ? candidate.draft.answerPayload.correctValue
      : null;
  const payload = candidate.draft?.answerPayload;
  const options = showOptions ? (payload?.options ?? []) : [];
  return (
    <>
      {isRepeat(candidate) && (
        <p className="rounded bg-brand-gold-tint px-2 py-1 text-caption font-semibold text-brand-bronze">
          مكرر: هذا السؤال جا في دفعة سابقة وما اعتمدته
        </p>
      )}
      <p className="font-semibold leading-heading">{candidate.draft?.prompt?.ar ?? "—"}</p>
      {(() => {
        const dish = laTahriqhaDishOf(candidate);
        if (!dish) return null;
        // لا تحرقها: the dish at a glance — its name, and the eight
        // cards with the five that belong.
        return (
          <div className="space-y-2" data-testid="batch-card-dish">
            <p className="text-body font-bold" data-testid="batch-card-dish-name">
              {dish.dishName}
              {dish.dishNote && (
                <span className="ms-2 text-small font-normal text-muted-foreground">{dish.dishNote}</span>
              )}
            </p>
            {dish.typed ? (
              // A typed dish: every key counts as correct; the room
              // types them, so there are no traps to show.
              <div className="space-y-1" data-testid="batch-card-dish-typed">
                <ul className="grid grid-cols-2 gap-1">
                  {dish.typed.ingredientKeys.map((key) => (
                    <li
                      key={key}
                      data-testid="batch-card-dish-key"
                      className="flex items-center gap-1 rounded border border-brand-navy bg-muted px-2 py-1 text-small font-semibold"
                    >
                      <Check className="size-3.5 shrink-0" aria-label="صحيح" />
                      <span>{key}</span>
                    </li>
                  ))}
                </ul>
                {dish.typed.nameKeys.length > 0 && (
                  <p className="text-caption text-muted-foreground" data-testid="batch-card-dish-name-keys">
                    مذكور في الاسم: {dish.typed.nameKeys.join("، ")}
                  </p>
                )}
                {dish.typed.extraKeys.length > 0 && (
                  <p className="text-caption text-muted-foreground" data-testid="batch-card-dish-extra-keys">
                    مو أساسي (يُرفض بدون حرق): {dish.typed.extraKeys.join("، ")}
                  </p>
                )}
              </div>
            ) : (
            <ul className="grid grid-cols-2 gap-1" data-testid="batch-card-dish-cards">
              {dish.cards.map((card) => (
                <li
                  key={card.localId}
                  data-testid={`batch-card-dish-card-${card.correct ? "correct" : "trap"}`}
                  className={`flex items-center gap-1 rounded border px-2 py-1 text-small ${
                    card.correct ? "border-brand-navy bg-muted font-semibold" : "border-dashed text-muted-foreground"
                  }`}
                >
                  {card.correct ? (
                    <Check className="size-3.5 shrink-0" aria-label="صحيحة" />
                  ) : (
                    <X className="size-3.5 shrink-0" aria-label="فخ" />
                  )}
                  <span>{card.label}</span>
                </li>
              ))}
            </ul>
            )}
          </div>
        );
      })()}
      {(() => {
        const top5 = top5CardOf(candidate);
        if (!top5) return null;
        // أفضل 5: the whole card — the ranking and its source, the
        // five in their order, and the five traps — so one look is
        // enough to approve it.
        return (
          <div className="space-y-2" data-testid="batch-card-top5">
            <p className="text-small text-muted-foreground" data-testid="batch-card-top5-basis">
              الترتيب حسب {top5.rankingBasis} ·{" "}
              {top5.sourceUrl ? (
                <a
                  href={top5.sourceUrl}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="underline"
                  data-testid="batch-card-top5-source"
                >
                  {top5.sourceLabel}
                </a>
              ) : (
                <span data-testid="batch-card-top5-source">{top5.sourceLabel}</span>
              )}
              {top5.asOfDate && <span> ({top5.asOfDate})</span>}
            </p>
            <ol className="space-y-1" data-testid="batch-card-top5-ranked">
              {top5.ranked.map((entry) => (
                <li
                  key={entry.id}
                  data-testid={`batch-card-top5-rank-${entry.rank}`}
                  className="flex items-center gap-2 rounded border border-brand-navy bg-muted px-2 py-1 text-small font-semibold"
                >
                  <span className="akwaan-numeral w-4 shrink-0 text-center">{entry.rank}</span>
                  <span>{entry.label}</span>
                </li>
              ))}
            </ol>
            <ul className="grid grid-cols-2 gap-1" data-testid="batch-card-top5-traps">
              {top5.traps.map((entry) => (
                <li
                  key={entry.id}
                  data-testid="batch-card-top5-trap"
                  className="flex items-center gap-1 rounded border border-dashed px-2 py-1 text-small text-muted-foreground"
                >
                  <X className="size-3.5 shrink-0" aria-label="فخ" />
                  <span>{entry.label}</span>
                </li>
              ))}
            </ul>
          </div>
        );
      })()}
      {(() => {
        const animal = qassaAtharAnimalOf(candidate);
        if (!animal) return null;
        // خمّن المخفي: the record a guess is compared against, value
        // by value, each with where it was read.
        return (
          <dl className="grid grid-cols-[auto_1fr_auto] gap-x-2 gap-y-1 text-small" data-testid="batch-card-animal">
            {animal.rows.map((row) => (
              <div key={row.key} className="contents" data-testid={`batch-card-animal-${row.key}`}>
                <dt className="text-muted-foreground">{row.label}</dt>
                <dd className="font-semibold">{row.value}</dd>
                <dd>
                  {row.source ? (
                    <a
                      href={row.source}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="text-caption underline"
                      data-testid={`batch-card-animal-source-${row.key}`}
                    >
                      المصدر
                    </a>
                  ) : (
                    <span className="text-caption text-destructive">بدون مصدر</span>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        );
      })()}
      {(() => {
        const place = travelCallPlaceOf(candidate);
        if (!place) return null;
        return (
          <div className="space-y-2 text-small" data-testid="batch-card-travel-call">
            {place.readableText && (
              <p
                className="rounded bg-brand-gold-tint px-2 py-1 font-semibold text-brand-bronze"
                data-testid="travel-call-readable-text"
              >
                في الصورة كتابة: <bdi>{place.readableText}</bdi>
              </p>
            )}
            {place.licenceMissing && (
              <p
                className="rounded bg-brand-gold-tint px-2 py-1 font-semibold text-brand-bronze"
                data-testid="travel-call-licence-missing"
              >
                رخصة الصورة مو مكتوبة. تأكد منها قبل الاعتماد.
              </p>
            )}
            {place.at && place.mapKey && (
              <div className="aspect-[688/392] w-full overflow-hidden rounded-lg border">
                <TravelCallMap mapKey={place.mapKey} view="tv" pins={[]} answer={place.at} />
              </div>
            )}
            {place.sight && (
              <p data-testid="travel-call-sight">
                في الصورة: <span className="font-semibold">{place.sight}</span>
              </p>
            )}
            <div>
              <p className="text-caption text-muted-foreground">الكلمات الممنوعة</p>
              <ul className="space-y-1">
                {place.forbidden.map((word) => (
                  <li key={word.label} data-testid="travel-call-word">
                    <span className="font-semibold">{word.label}</span>
                    {word.others.length > 0 && (
                      <span className="text-muted-foreground"> ({word.others.join("، ")})</span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="text-caption text-muted-foreground">التلميحات، من الأصعب إلى الأسهل</p>
              <ol className="list-inside list-decimal space-y-1">
                {place.clues.map((clue, index) => (
                  <li key={index}>
                    <span data-testid="travel-call-clue">{clue.text}</span>
                    {clue.source && (
                      <a
                        href={clue.source}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="ms-2 text-caption text-muted-foreground underline"
                        data-testid="travel-call-clue-source"
                      >
                        المصدر
                      </a>
                    )}
                  </li>
                ))}
              </ol>
            </div>
            <p className="text-caption text-muted-foreground">
              {place.article && (
                <a
                  href={place.article}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="underline"
                  data-testid="travel-call-source"
                >
                  مصدر التلميحات
                </a>
              )}
              {place.licence && (
                <span className="ms-2">
                  رخصة الصورة:{" "}
                  <bdi data-testid="travel-call-licence">{place.licence}</bdi>
                </span>
              )}
            </p>
          </div>
        );
      })()}
      {(() => {
        const film = laqathaFilmOf(candidate);
        if (!film) return null;
        return (
          <div className="space-y-2 text-small" data-testid="batch-card-laqatha">
            {film.weak.length > 0 && (
              <p
                className="rounded bg-brand-gold-tint px-2 py-1 font-semibold text-brand-bronze"
                data-testid="laqatha-weak"
              >
                {film.weak.join("، ")}
              </p>
            )}
            <p className="text-caption text-muted-foreground">الأدلة، من الأصعب إلى الأسهل</p>
            <ol className="space-y-1">
              {film.clues.map((clue, index) => (
                <li key={index} className="flex items-baseline gap-2">
                  <span className="akwaan-numeral shrink-0 font-bold" data-testid="laqatha-points">
                    {clue.points}
                  </span>
                  <span className="min-w-0">
                    <bdi data-testid="laqatha-clue">{clue.text}</bdi>
                    {clue.source && (
                      <a
                        href={clue.source}
                        target="_blank"
                        rel="noreferrer noopener"
                        title={clue.quote ?? undefined}
                        className="ms-2 text-caption text-muted-foreground underline"
                        data-testid="laqatha-clue-source"
                      >
                        المصدر
                      </a>
                    )}
                  </span>
                </li>
              ))}
            </ol>
            {film.others.length > 0 && (
              <details className="text-caption text-muted-foreground">
                <summary>ينحسب صح كذلك ({film.others.length})</summary>
                <p data-testid="laqatha-accepted">
                  {film.others.map((answer, index) => (
                    <span key={answer}>
                      {index > 0 && " · "}
                      <bdi>{answer}</bdi>
                    </span>
                  ))}
                </p>
              </details>
            )}
          </div>
        );
      })()}
      {candidate.authoring?.songSound && (
        // Heard, so the reviewer reads which songs are in the clip.
        <div className="space-y-1 text-small" data-testid="batch-card-song-sound">
          <p className="font-semibold">{candidate.authoring.songSound.answer}</p>
          <p className="text-caption text-muted-foreground">الأغاني في المقطع</p>
          <ol className="list-inside list-decimal space-y-1">
            {candidate.authoring.songSound.songs.map((song, index) => (
              <li key={index} data-testid="song-sound-song">
                <bdi className="font-semibold">{song.title}</bdi>
                {song.singer && <bdi className="ms-1">({song.singer})</bdi>}
                {httpsOnly(song.url) && (
                  <a
                    href={song.url}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="ms-2 text-caption text-muted-foreground underline"
                  >
                    المصدر
                  </a>
                )}
              </li>
            ))}
          </ol>
          {gameplaySlot(candidate)?.provenance?.licenceNote && (
            <p className="text-caption text-muted-foreground">
              الحقوق: <bdi>{gameplaySlot(candidate)?.provenance?.licenceNote}</bdi>
            </p>
          )}
        </div>
      )}
      {firstNoteClueOf(candidate) && (
        // من أول نغمة: the one clue both teams see before bidding.
        <p className="text-small text-muted-foreground" data-testid="batch-card-first-note-clue">
          {firstNoteClueOf(candidate)}
        </p>
      )}
      {options.length > 0 ? (
        <ul className="space-y-2" data-testid="question-options">
          {options.map((option) => {
            const right = option.id === payload?.correctOptionId;
            return (
              <li
                key={option.id}
                className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-body ${
                  right ? "border-brand-navy bg-muted font-bold" : "text-muted-foreground"
                }`}
              >
                <span className="min-w-0 flex-1">{option.label?.ar ?? "—"}</span>
                {right && <Check className="size-5 shrink-0" role="img" aria-label="الجواب الصحيح" />}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="flex items-center gap-2 rounded bg-muted px-2 py-1 text-small" data-testid="batch-card-answer">
          {colourHue !== null && (
            // Drawn exactly as the game draws the answer (hueColour), so
            // the reviewer compares the picture with the colour played.
            <span
              aria-hidden
              data-testid="batch-card-colour"
              className="inline-block h-6 w-12 shrink-0 rounded border border-black/20"
              style={{ backgroundColor: hueColour(colourHue) }}
            />
          )}
          <span>{answerOf(candidate)}</span>
        </p>
      )}
    </>
  );
}
