import { readFileSync } from 'fs';
import { join } from 'path';
import { inspectMp4Clip, Mp4ClipError } from './mp4-clip';

/** Two seconds of ffmpeg's own test picture and a tone: H.264 + AAC. */
const CLIP = readFileSync(
  join(__dirname, '../../../test/fixtures/media/generated-clip.mp4'),
);

/** The same file with one four-letter box or codec name replaced everywhere. */
const renamed = (from: string, to: string): Buffer => {
  const bytes = Buffer.from(CLIP);
  for (
    let at = bytes.indexOf(from, 0, 'latin1');
    at !== -1;
    at = bytes.indexOf(from, at + 4, 'latin1')
  ) {
    bytes.write(to, at, 'latin1');
  }
  return bytes;
};

/** The same file claiming another length in its movie header (version 0). */
const lasting = (seconds: number): Buffer => {
  const bytes = Buffer.from(CLIP);
  const header = bytes.indexOf('mvhd', 0, 'latin1') + 4;
  const timescale = bytes.readUInt32BE(header + 12);
  bytes.writeUInt32BE(Math.round(seconds * timescale), header + 16);
  return bytes;
};

const refusal = (bytes: Buffer): string => {
  try {
    inspectMp4Clip(bytes);
    return 'accepted';
  } catch (error) {
    if (error instanceof Mp4ClipError) return error.code;
    throw error;
  }
};

describe('inspectMp4Clip', () => {
  it('accepts H.264 with AAC and reads its length from the file', () => {
    expect(inspectMp4Clip(CLIP).durationMs).toBeGreaterThanOrEqual(2000);
    expect(inspectMp4Clip(CLIP).durationMs).toBeLessThan(2100);
  });

  it.each([
    ['text renamed to .mp4', Buffer.from('not a video at all, just words')],
    ['an empty file', Buffer.alloc(0)],
    ['an mp4 cut off before its index', CLIP.subarray(0, 60)],
    ['a WebM header', Buffer.from('1a45dfa39f4286810142f7810142f28104', 'hex')],
  ])('refuses %s', (_name, bytes) => {
    expect(refusal(bytes)).toBe('CLIP_NOT_MP4');
  });

  it('refuses a picture codec Chrome and Safari do not share', () => {
    expect(refusal(renamed('avc1', 'hvc1'))).toBe('CLIP_VIDEO_CODEC');
  });

  it('refuses H.264 in a profile browsers do not play (4:4:4)', () => {
    const bytes = Buffer.from(CLIP);
    bytes[bytes.indexOf('avcC', 0, 'latin1') + 5] = 244;
    expect(refusal(bytes)).toBe('CLIP_VIDEO_CODEC');
  });

  it('refuses a clip with no sound: the question needs it', () => {
    expect(refusal(renamed('soun', 'meta'))).toBe('CLIP_AUDIO_REQUIRED');
  });

  it('refuses sound that is not AAC', () => {
    expect(refusal(renamed('mp4a', 'Opus'))).toBe('CLIP_AUDIO_CODEC');
  });

  it('refuses a sound file with no picture', () => {
    expect(refusal(renamed('vide', 'meta'))).toBe('CLIP_VIDEO_REQUIRED');
  });

  it('allows fifteen seconds and refuses more', () => {
    expect(refusal(lasting(15))).toBe('accepted');
    expect(refusal(lasting(16))).toBe('CLIP_TOO_LONG');
  });

  it('never hangs or throws something else on damaged bytes', () => {
    for (let at = 0; at < CLIP.length; at += 7) {
      const bytes = Buffer.from(CLIP);
      bytes[at] = 0xff;
      expect(typeof refusal(bytes)).toBe('string');
      expect(typeof refusal(CLIP.subarray(0, at))).toBe('string');
    }
  });
});
