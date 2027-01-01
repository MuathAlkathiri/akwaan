import {
  ContentMediaType,
  isRyoClipDuration,
} from '../../world-content/domain/world-content.constants';
import { ContentItemMedia } from '../../world-content/domain/world-content.types';

/**
 * The player-facing shape of one question's supplementary media: enough to
 * render it, nothing that identifies its storage. `path`/`filename`/`mimetype`/
 * `size` can carry answer-bearing names and never belong in a public
 * projection — only `url` and an optional caption do.
 */
export interface SafeQuestionMedia {
  type: 'image' | 'audio';
  url: string;
  altText?: string;
}

/** A clip the shared screen plays before its question opens. */
export interface SafeQuestionClip {
  type: 'video';
  url: string;
  durationMs: number;
}

/**
 * Narrows a ContentItem's raw media to the safe public shape, or `null` for a
 * text-only question. Never throws: unsupported/malformed media (missing
 * asset, blank url, `none`/`video`) degrades to no media rather than failing
 * the projection — a question is never left unrenderable because one field
 * was authored oddly.
 *
 * The one canonical narrowing used by every mechanic whose question media is a
 * single generic `ContentItem.media` (RYO, Closest). Mechanics with their own
 * per-part media shape (Laqatha's per-clue ladder, First Note's mandatory
 * audio) keep their own narrower projection — this only reduces duplication
 * where the need is genuinely identical.
 */
export function toSafeQuestionMedia(
  media: ContentItemMedia | null | undefined,
): SafeQuestionMedia | null {
  if (!media) return null;
  if (
    media.type !== ContentMediaType.IMAGE &&
    media.type !== ContentMediaType.AUDIO
  ) {
    return null;
  }
  const url = media.assets?.[0]?.url?.trim();
  if (!url) return null;
  const isImage = media.type === ContentMediaType.IMAGE;
  const altText = media.assets[0]?.altText?.trim();
  return {
    type: isImage ? 'image' : 'audio',
    url,
    // A caption travels only where something renders it, and for audio nothing
    // does: every `altText` consumer in the app is an `<img alt=…>`, and every
    // audio component takes a URL and nothing else. So on an audio question the
    // caption is pure leak surface — «أم كلثوم — أنت عمري» reaching a device
    // that will never display it, in a round whose whole question is the name
    // of the song. Images keep theirs: there it is the accessible name.
    ...(isImage && altText ? { altText } : {}),
  };
}

/**
 * The whole picture of a question that was asked with something taken off it (a
 * card without its rating): what stands in its place once the answer is
 * settled, or `null`. Only a picture follows a picture.
 *
 * It shows the answer, so a mechanic projects it after the answer and never
 * before, not even to load it early.
 */
export function toSafeRevealPicture(item: {
  media?: ContentItemMedia | null;
  revealMedia?: ContentItemMedia | null;
}): SafeQuestionMedia | null {
  const asked = toSafeQuestionMedia(item.media);
  const whole = toSafeQuestionMedia(item.revealMedia);
  return asked?.type === 'image' &&
    whole?.type === 'image' &&
    whole.url !== asked.url
    ? whole
    : null;
}

/**
 * The same narrowing for a video clip, or `null` when it is not a playable one.
 *
 * Kept apart from `toSafeQuestionMedia` on purpose: only اقرأ خصمك waits for a
 * clip to end, so only it may receive one. Every other mechanic keeps getting
 * `null` for a video. Without a trustworthy length the server could not know
 * when the question opens, so such a clip is no clip.
 */
export function toSafeQuestionClip(
  media: ContentItemMedia | null | undefined,
): SafeQuestionClip | null {
  if (media?.type !== ContentMediaType.VIDEO) return null;
  const asset = media.assets?.[0];
  const url = asset?.url?.trim();
  if (!url || !isRyoClipDuration(asset?.durationMs)) return null;
  return { type: 'video', url, durationMs: asset.durationMs };
}
