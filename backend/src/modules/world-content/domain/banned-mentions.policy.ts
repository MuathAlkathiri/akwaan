/**
 * Owner, 2026-12-22: no question in any World may mention Israel. One rule,
 * read by both gates an item can pass: the Content Engine's screen and
 * ContentItemService, which hand-written and Admin items are saved through.
 */
export const ISRAEL_MENTION_CODE = 'MENTIONS_ISRAEL';
export const ISRAEL_MENTION_REASON =
  'no question may mention Israel, in any World (owner, 2026-12-22)';

/**
 * Spelling is folded before matching: tashkeel, tatweel, invisible marks and
 * the hamza's seat (إ أ ا, ئ ي) do not change the word.
 */
function foldSpelling(text: string): string {
  return text
    .replace(/\p{Cf}/gu, '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/ٱ/g, 'ا')
    .replace(/[ىی]/g, 'ي')
    .toLowerCase();
}

/**
 * The Arabic form is matched inside a word, so any attached prefix or suffix
 * is covered; no other Arabic word holds these letters. The English form must
 * start its word: «Disraeli» is somebody else. «بني إسرائيل» is refused too,
 * since the rule is about any mention.
 */
const ISRAEL = /اسر(?:ا[ءي]{1,2}|[ءي]{2})ل|(?<!\p{L})israel/u;

export function mentionsIsrael(text: string): boolean {
  return ISRAEL.test(foldSpelling(text));
}

/** File addresses and authoring evidence: stored on the item, never shown. */
const UNSEEN_KEY =
  /(?:url|evidence|provenanceNote)$|^(?:path|filename|mimetype)$/i;
const ADDRESS = /^\s*https?:\/\//i;

function collectTexts(value: unknown, texts: string[]): void {
  if (typeof value === 'string') {
    if (!ADDRESS.test(value)) texts.push(value);
  } else if (Array.isArray(value)) {
    value.forEach((entry) => collectTexts(entry, texts));
  } else if (
    typeof (value as { toJSON?: unknown } | null)?.toJSON === 'function'
  ) {
    // A stored item's parts are Mongoose documents, which link back to their
    // parent: walked as they are, the walk never ends.
    collectTexts((value as { toJSON(): unknown }).toJSON(), texts);
  } else if (value && typeof value === 'object') {
    for (const [key, entry] of Object.entries(value)) {
      if (typeof entry === 'string' && UNSEEN_KEY.test(key)) continue;
      collectTexts(entry, texts);
    }
  }
}

/** Every text of an item that a player can read, whatever its mechanic. */
export function playerVisibleTextsOf(item: {
  prompt?: unknown;
  answerPayload?: unknown;
  mechanicPayload?: unknown;
  media?: unknown;
  revealMedia?: unknown;
  metadata?: unknown;
}): string[] {
  const texts: string[] = [];
  collectTexts(
    [
      item.prompt,
      item.answerPayload,
      item.mechanicPayload,
      item.media,
      item.revealMedia,
      (item.metadata as { subject?: unknown } | null | undefined)?.subject,
    ],
    texts,
  );
  return texts;
}
