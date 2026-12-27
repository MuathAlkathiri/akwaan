/**
 * The Match titles (batch 7): every title a challenge can award, as the
 * reference draws them («كل الألقاب»). The server decides who holds each one
 * (`snapshot.match.titles`); this file only knows how a title looks.
 *
 * `art` is the inner markup of a 120×120 drawing, used both on screen and in
 * the share image, so the two can never drift apart.
 */
export interface MatchTitleDefinition {
  key: string;
  modeKey: string;
  /** The challenge's name, over the title in the catalogue. */
  challengeAr: string;
  titleAr: string;
  /** What earns it, in the catalogue («أكثر قراءات صح للخصم»). */
  descriptionAr: string;
  art: string;
}

export const MATCH_TITLE_DEFINITIONS: readonly MatchTitleDefinition[] = [
  {
    key: "ryo-camera",
    modeKey: "read-your-opponent",
    challengeAr: "اقرأ خصمك",
    titleAr: "كاميرا مراقبة",
    descriptionAr: "أكثر قراءات صح للخصم",
    art: "<g stroke=\"#1B173B\" stroke-width=\"5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M14 96V66\" fill=\"none\" stroke-width=\"9\"></path><path d=\"M14 78h22l10-14\" fill=\"none\" stroke-width=\"9\"></path><g transform=\"rotate(14 66 48)\"><rect x=\"26\" y=\"30\" width=\"70\" height=\"38\" rx=\"10\" fill=\"#FFFFFF\"></rect><rect x=\"20\" y=\"22\" width=\"72\" height=\"14\" rx=\"7\" fill=\"#EAE4FA\"></rect><circle cx=\"94\" cy=\"50\" r=\"15\" fill=\"#8DD3F5\"></circle><circle cx=\"96\" cy=\"50\" r=\"5\" fill=\"#1B173B\"></circle><circle cx=\"42\" cy=\"54\" r=\"4\" fill=\"#FF7B6B\" stroke-width=\"3\"></circle></g></g>",
  },
  {
    key: "bomb-fridge",
    modeKey: "bomb",
    challengeAr: "القنبلة",
    titleAr: "الثلاجة",
    descriptionAr: "أكثر أجوبة والقنبلة باليد",
    art: "<g stroke=\"#1B173B\" stroke-width=\"5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"30\" y=\"10\" width=\"60\" height=\"96\" rx=\"12\" fill=\"#8DD3F5\"></rect><path d=\"M30 46h60M42 26v10M42 58v14M38 106v6M82 106v6\" fill=\"none\"></path><circle cx=\"56\" cy=\"70\" r=\"3.500\" fill=\"#1B173B\" stroke=\"none\"></circle><circle cx=\"76\" cy=\"70\" r=\"3.500\" fill=\"#1B173B\" stroke=\"none\"></circle><path d=\"M60 79c4 4 8 4 12 0\" fill=\"none\" stroke-width=\"4\"></path><path d=\"M98 28l12 12M110 28L98 40M104 25v18M96 34h16\" stroke=\"#4FA9DE\" stroke-width=\"4\" fill=\"none\"></path></g>",
  },
  {
    key: "closest-mm",
    modeKey: "closest",
    challengeAr: "مين أقرب",
    titleAr: "بالمليمتر",
    descriptionAr: "الأقرب أكثر مرات",
    art: "<g stroke=\"#1B173B\" stroke-width=\"5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><g transform=\"rotate(-32 60 60)\"><rect x=\"6\" y=\"40\" width=\"108\" height=\"38\" rx=\"7\" fill=\"#FFD35C\"></rect><path d=\"M20 40v14M34 40v9M48 40v14M62 40v9M76 40v14M90 40v9M102 40v14\" fill=\"none\" stroke-width=\"4\"></path><circle cx=\"51\" cy=\"62\" r=\"3.500\" fill=\"#1B173B\" stroke=\"none\"></circle><circle cx=\"69\" cy=\"62\" r=\"3.500\" fill=\"#1B173B\" stroke=\"none\"></circle><path d=\"M54 71c4 4 8 4 12 0\" fill=\"none\" stroke-width=\"4\"></path></g></g>",
  },
  {
    key: "top5-illusion",
    modeKey: "top-5",
    challengeAr: "أفضل 5",
    titleAr: "بياع الوهم",
    descriptionAr: "أكثر بطاقات خربانة مدسوسة",
    art: "<g stroke=\"#1B173B\" stroke-width=\"5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M24 46h72l-7 60H31z\" fill=\"#FFFFFF\"></path><path d=\"M42 46c0-26 36-26 36 0\" fill=\"none\"></path><path d=\"M60 58c12 0 18 8 18 17 0 13-18 21-18 21S42 88 42 75c0-9 6-17 18-17z\" fill=\"#FF7B6B\"></path><path d=\"M54 72c1-8 12-7 12 0 0 5-6 5-6 10M60 88v.5\" stroke=\"#FFFFFF\" fill=\"none\"></path></g>",
  },
  {
    key: "combo-nobrakes",
    modeKey: "combo",
    challengeAr: "الكومبو",
    titleAr: "بدون فرامل",
    descriptionAr: "أطول سلسلة أجوبة صح",
    art: "<g stroke=\"#1B173B\" stroke-width=\"5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M26 70c0-10 8-16 18-16h30c12 0 22 8 22 20v10H20v-8z\" fill=\"#FF7B6B\"></path><path d=\"M42 54l8-16h20l10 16\" fill=\"#8DD3F5\"></path><circle cx=\"38\" cy=\"86\" r=\"11\" fill=\"#FFFFFF\"></circle><circle cx=\"80\" cy=\"86\" r=\"11\" fill=\"#FFFFFF\"></circle><path d=\"M104 50h12M102 64h14M106 78h10\" stroke-width=\"4\" fill=\"none\"></path></g>",
  },
  {
    key: "marhala-elevator",
    modeKey: "marhala",
    challengeAr: "المرحلة",
    titleAr: "الأصنصير",
    descriptionAr: "أكثر خطوات لفوق للفريق",
    art: "<g stroke=\"#1B173B\" stroke-width=\"5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"20\" y=\"22\" width=\"80\" height=\"88\" rx=\"8\" fill=\"#EAE4FA\"></rect><rect x=\"33\" y=\"42\" width=\"54\" height=\"68\" fill=\"#FFFFFF\"></rect><path d=\"M60 42v68\" fill=\"none\"></path><path d=\"M60 12l-9 9h18z\" fill=\"#5FD6A0\"></path><path d=\"M47 80V62M41 68l6-6 6 6M73 80V62M67 68l6-6 6 6\" fill=\"none\" stroke-width=\"4\"></path><circle cx=\"60\" cy=\"32\" r=\"3\" fill=\"#1B173B\" stroke=\"none\"></circle></g>",
  },
  {
    key: "xo-brain",
    modeKey: "moving-xo",
    challengeAr: "إكس أو",
    titleAr: "مخ ومخيخ",
    descriptionAr: "العلامة اللي حسمت اللعبة",
    art: "<g stroke=\"#1B173B\" stroke-width=\"5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M58 22c-8-10-26-6-27 8-13 2-18 18-9 27-8 11 0 27 14 26 3 12 20 14 24 3z\" fill=\"#F7A8C4\"></path><path d=\"M62 22c8-10 26-6 27 8 13 2 18 18 9 27 8 11 0 27-14 26-3 12-20 14-24 3z\" fill=\"#F7A8C4\"></path><path d=\"M36 44c8-2 12 4 10 10M84 44c-8-2-12 4-10 10M40 70c6-4 10 0 10 4M80 70c-6-4-10 0-10 4\" fill=\"none\" stroke-width=\"4\"></path><path d=\"M46 104l-8 8M74 104l8 8M60 102v12\" stroke=\"#D9B168\" fill=\"none\"></path></g>",
  },
  {
    key: "laqatha-lighthand",
    modeKey: "laqatha",
    challengeAr: "القطها",
    titleAr: "يد خفيفة",
    descriptionAr: "لقطة صح من أقل أدلة",
    art: "<g stroke=\"#1B173B\" stroke-width=\"5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M42 64V30a8 8 0 0 1 16 0v26-32a8 8 0 0 1 16 0v32-24a8 8 0 0 1 16 0v46c0 20-12 32-31 32-14 0-22-6-29-18L18 72c-4-8 6-14 12-7z\" fill=\"#FFD9A8\"></path><path d=\"M100 18l10-8M104 34h12M18 30L8 22M16 46H4\" fill=\"none\" stroke-width=\"4\"></path></g>",
  },
  {
    key: "firstnote-radio",
    modeKey: "first-note",
    challengeAr: "من أول نغمة",
    titleAr: "راديو السيارة",
    descriptionAr: "أغنية من أقل ثواني",
    art: "<g stroke=\"#1B173B\" stroke-width=\"5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M88 34L104 8\" fill=\"none\"></path><rect x=\"12\" y=\"34\" width=\"96\" height=\"66\" rx=\"14\" fill=\"#F5A04C\"></rect><circle cx=\"40\" cy=\"68\" r=\"19\" fill=\"#FFFFFF\"></circle><circle cx=\"40\" cy=\"68\" r=\"7\" fill=\"#1B173B\"></circle><rect x=\"68\" y=\"48\" width=\"30\" height=\"14\" rx=\"4\" fill=\"#FFFFFF\"></rect><circle cx=\"74\" cy=\"80\" r=\"5\" fill=\"#FFFFFF\" stroke-width=\"4\"></circle><circle cx=\"92\" cy=\"80\" r=\"5\" fill=\"#FFFFFF\" stroke-width=\"4\"></circle><path d=\"M26 100v8M94 100v8\" fill=\"none\"></path></g>",
  },
  {
    key: "qassa-detective",
    modeKey: "qassa-athar",
    challengeAr: "خمّن المخفي",
    titleAr: "محقق الحارة",
    descriptionAr: "الجواب بأقل تخمينات",
    art: "<g stroke=\"#1B173B\" stroke-width=\"5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M74 74l30 30\" fill=\"none\" stroke-width=\"13\"></path><circle cx=\"50\" cy=\"60\" r=\"33\" fill=\"#8DD3F5\"></circle><circle cx=\"39\" cy=\"62\" r=\"3.500\" fill=\"#1B173B\" stroke=\"none\"></circle><circle cx=\"61\" cy=\"62\" r=\"3.500\" fill=\"#1B173B\" stroke=\"none\"></circle><path d=\"M44 71c4 4 8 4 12 0\" fill=\"none\" stroke-width=\"4\"></path><path d=\"M12 36h76\" stroke-width=\"8\" fill=\"none\"></path><path d=\"M26 34c0-30 48-30 48 0z\" fill=\"#B98B5E\"></path></g>",
  },
  {
    key: "latahriqha-chef",
    modeKey: "la-tahriqha",
    challengeAr: "لا تحرقها",
    titleAr: "شيف العزايم",
    descriptionAr: "أكثر نقاط من الأطباق",
    art: "<g stroke=\"#1B173B\" stroke-width=\"5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M34 64C10 60 12 30 36 32c4-22 44-22 48 0 24-2 26 28 2 32v36H34z\" fill=\"#FFFFFF\"></path><path d=\"M34 86h52M48 64v10M60 62v12M72 64v10\" fill=\"none\" stroke-width=\"4\"></path><path d=\"M46 100v8M74 100v8\" fill=\"none\"></path></g>",
  },
  {
    key: "travel-guide",
    modeKey: "travel-call",
    challengeAr: "رسالة من المسافر",
    titleAr: "المرشد السياحي",
    descriptionAr: "أكثر نقاط من الرحلات",
    art: "<g stroke=\"#1B173B\" stroke-width=\"5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M10 40l32-12 36 12 32-12v62l-32 12-36-12-32 12z\" fill=\"#8DD3F5\"></path><path d=\"M42 28v62M78 40v62\" fill=\"none\"></path><path d=\"M60 78C44 56 36 46 36 32a24 24 0 0 1 48 0c0 14-8 24-24 46z\" fill=\"#F5A04C\"></path><circle cx=\"60\" cy=\"32\" r=\"9\" fill=\"#FFFFFF\"></circle></g>",
  },
  {
    key: "eraser-artist",
    modeKey: "eraser",
    challengeAr: "رسمسح",
    titleAr: "فنان الجلسة",
    descriptionAr: "أكثر نقاط من الرسم والمسح",
    art: "<g stroke=\"#1B173B\" stroke-width=\"5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M58 20c26 0 46 16 46 38 0 14-10 20-22 18-9-2-14 5-10 13 4 9-3 15-14 15-26 0-44-18-44-42s18-42 44-42z\" fill=\"#FFFFFF\"></path><circle cx=\"36\" cy=\"52\" r=\"7\" fill=\"#E5322D\"></circle><circle cx=\"58\" cy=\"40\" r=\"7\" fill=\"#F5C518\"></circle><circle cx=\"80\" cy=\"52\" r=\"7\" fill=\"#2D7FF0\"></circle><circle cx=\"38\" cy=\"76\" r=\"7\" fill=\"#2F9E4F\"></circle></g>",
  },
  {
    key: "oddpiece-sixsix",
    modeKey: "odd-piece",
    challengeAr: "القطعة الدخيلة",
    titleAr: "ستة على ستة",
    descriptionAr: "أكثر قطع دخيلة انكشفت",
    art: "<g stroke=\"#1B173B\" stroke-width=\"5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"32\" cy=\"62\" r=\"25\" fill=\"#FFFFFF\"></circle><circle cx=\"88\" cy=\"62\" r=\"25\" fill=\"#FFFFFF\"></circle><path d=\"M57 58c2-3 4-3 6 0M8 54L2 46M112 54l6-8\" fill=\"none\"></path><text x=\"32\" y=\"76\" text-anchor=\"middle\" font-size=\"38\" font-weight=\"700\" fill=\"#1B173B\" stroke=\"none\">6</text><text x=\"88\" y=\"76\" text-anchor=\"middle\" font-size=\"38\" font-weight=\"700\" fill=\"#1B173B\" stroke=\"none\">6</text></g>",
  },
];

const BY_KEY = new Map(MATCH_TITLE_DEFINITIONS.map((title) => [title.key, title]));
const BY_MODE = new Map(
  MATCH_TITLE_DEFINITIONS.map((title) => [title.modeKey, title]),
);

/** A title's drawing, by its key (or, failing that, its challenge). */
export function titleArt(key: string, modeKey?: string): string {
  return (BY_KEY.get(key) ?? (modeKey ? BY_MODE.get(modeKey) : undefined))
    ?.art ?? MVP_MEDAL_ART;
}

/** The MVP's rosette, in the same 120×120 frame. */
export const MVP_MEDAL_ART = "<g stroke=\"#1B173B\" stroke-width=\"5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M40 70L26 112l18-8 10 14 10-38M80 70l14 42-18-8-10 14-10-38\" fill=\"#57429F\"></path><path d=\"M60.0 5.0L69.6 14.3L82.5 11.0L86.2 23.8L99.0 27.5L95.7 40.4L105.0 50.0L95.7 59.6L99.0 72.5L86.2 76.2L82.5 89.0L69.6 85.7L60.0 95.0L50.4 85.7L37.5 89.0L33.8 76.2L21.0 72.5L24.3 59.6L15.0 50.0L24.3 40.4L21.0 27.5L33.8 23.8L37.5 11.0L50.4 14.3Z\" fill=\"#D9B168\"></path><circle cx=\"60\" cy=\"50\" r=\"28\" fill=\"#FFFFFF\"></circle><path d=\"M60 33l5.5 11.5 12.5 1.5-9 8.5 2.4 12.5L60 58l-11.4 6 2.4-12.5-9-8.5 12.5-1.5z\" fill=\"#D9B168\" stroke-width=\"4\"></path></g>";

/** A whole SVG document for one 120×120 drawing (for an `<img>` or a canvas). */
export function artDocument(art: string, viewBox = "0 0 120 120"): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">${art}</svg>`;
}
