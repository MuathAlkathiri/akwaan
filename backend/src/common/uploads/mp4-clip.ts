/**
 * Reads what an uploaded clip actually is, from its bytes.
 *
 * A question's clip has to play on whatever browser drives the shared screen,
 * so exactly one shape is accepted: an MP4 with one H.264 picture track and one
 * AAC sound track, up to fifteen seconds. The name and the type the uploader
 * claimed say nothing about any of that; the file's own index (`moov`) does.
 */
export type Mp4ClipErrorCode =
  | 'CLIP_NOT_MP4'
  | 'CLIP_VIDEO_REQUIRED'
  | 'CLIP_VIDEO_CODEC'
  | 'CLIP_AUDIO_REQUIRED'
  | 'CLIP_AUDIO_CODEC'
  | 'CLIP_TOO_LONG';

export class Mp4ClipError extends Error {
  constructor(
    readonly code: Mp4ClipErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'Mp4ClipError';
  }
}

export const CLIP_MAX_DURATION_MS = 15_000;
/** Editors that cut at 15 s leave the last sound frame hanging past it. */
const DURATION_SLACK_MS = 250;
/** Baseline, Main, Extended, High: what every browser decodes. */
const PLAYABLE_H264_PROFILES = [66, 77, 88, 100];
/** MPEG-4 Audio in an `esds` descriptor. */
const AAC_OBJECT_TYPE = 0x40;

interface Box {
  type: string;
  body: Buffer;
}

/** The boxes laid end to end in `bytes`. Stops at the first that does not fit. */
function boxesOf(bytes: Buffer): Box[] {
  const boxes: Box[] = [];
  let at = 0;
  while (at + 8 <= bytes.length) {
    let size = bytes.readUInt32BE(at);
    let header = 8;
    if (size === 1) {
      if (at + 16 > bytes.length) break;
      size = Number(bytes.readBigUInt64BE(at + 8));
      header = 16;
    } else if (size === 0) {
      size = bytes.length - at;
    }
    if (size < header || at + size > bytes.length) break;
    boxes.push({
      type: bytes.toString('latin1', at + 4, at + 8),
      body: bytes.subarray(at + header, at + size),
    });
    at += size;
  }
  return boxes;
}

function find(bytes: Buffer, ...path: string[]): Buffer | undefined {
  let body: Buffer | undefined = bytes;
  for (const type of path) {
    body = body && boxesOf(body).find((box) => box.type === type)?.body;
  }
  return body;
}

/** `mvhd` and `mdhd` lay their timescale and duration out the same way. */
function headerDurationMs(header: Buffer | undefined): number {
  if (!header?.length) return 0;
  const wide = header[0] === 1;
  if (header.length < (wide ? 32 : 20)) return 0;
  const timescale = header.readUInt32BE(wide ? 20 : 12);
  const duration = wide
    ? Number(header.readBigUInt64BE(24))
    : header.readUInt32BE(16);
  return timescale > 0 ? (duration / timescale) * 1000 : 0;
}

/** The first sample entry: its codec name and everything after its header. */
function sampleEntry(track: Buffer): Box | undefined {
  const stsd = find(track, 'mdia', 'minf', 'stbl', 'stsd');
  return stsd && stsd.length > 8 ? boxesOf(stsd.subarray(8))[0] : undefined;
}

function isPlayableH264(entry: Box | undefined): boolean {
  if (!entry || !['avc1', 'avc3'].includes(entry.type)) return false;
  const config = find(entry.body.subarray(78), 'avcC');
  return Boolean(config && PLAYABLE_H264_PROFILES.includes(config[1]));
}

/** `mp4a` also names MP3 inside an MP4, so the descriptor is what decides. */
function isAac(entry: Box | undefined): boolean {
  if (entry?.type !== 'mp4a') return false;
  const esds = find(entry.body.subarray(28), 'esds');
  if (!esds) return false;
  let at = 4;
  const enter = (tag: number): boolean => {
    if (esds[at] !== tag) return false;
    at += 1;
    for (let read = 0; read < 4; read += 1) {
      const more = esds[at] & 0x80;
      at += 1;
      if (!more) break;
    }
    return true;
  };
  if (!enter(0x03)) return false;
  at += 3;
  return enter(0x04) && esds[at] === AAC_OBJECT_TYPE;
}

export function inspectMp4Clip(bytes: Buffer): { durationMs: number } {
  const top = boxesOf(bytes);
  const moov = top.find((box) => box.type === 'moov')?.body;
  if (top[0]?.type !== 'ftyp' || !moov) {
    throw new Mp4ClipError('CLIP_NOT_MP4', 'The clip must be an MP4 file');
  }
  const tracks = boxesOf(moov)
    .filter((box) => box.type === 'trak')
    .map((box) => box.body);
  const ofKind = (kind: string) =>
    tracks.filter(
      (track) =>
        find(track, 'mdia', 'hdlr')?.toString('latin1', 8, 12) === kind,
    );
  const video = ofKind('vide');
  const audio = ofKind('soun');
  if (video.length !== 1) {
    throw new Mp4ClipError(
      'CLIP_VIDEO_REQUIRED',
      'The clip must have one picture track',
    );
  }
  if (!isPlayableH264(sampleEntry(video[0]))) {
    throw new Mp4ClipError(
      'CLIP_VIDEO_CODEC',
      'The clip picture must be 8-bit H.264',
    );
  }
  if (audio.length !== 1) {
    throw new Mp4ClipError(
      'CLIP_AUDIO_REQUIRED',
      'The clip must have one sound track',
    );
  }
  if (!isAac(sampleEntry(audio[0]))) {
    throw new Mp4ClipError('CLIP_AUDIO_CODEC', 'The clip sound must be AAC');
  }
  // The longest of the three, so one header cannot understate the clip.
  const durationMs = Math.ceil(
    Math.max(
      headerDurationMs(find(moov, 'mvhd')),
      headerDurationMs(find(video[0], 'mdia', 'mdhd')),
      headerDurationMs(find(audio[0], 'mdia', 'mdhd')),
    ),
  );
  if (durationMs <= 0) {
    // A fragmented or still-recording file: it states no length to wait for.
    throw new Mp4ClipError(
      'CLIP_NOT_MP4',
      'The clip does not state its length',
    );
  }
  if (durationMs > CLIP_MAX_DURATION_MS + DURATION_SLACK_MS) {
    throw new Mp4ClipError(
      'CLIP_TOO_LONG',
      `The clip must be ${CLIP_MAX_DURATION_MS / 1000} seconds or shorter`,
    );
  }
  return { durationMs: Math.min(durationMs, CLIP_MAX_DURATION_MS) };
}
