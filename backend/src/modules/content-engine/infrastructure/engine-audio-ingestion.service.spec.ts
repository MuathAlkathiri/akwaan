import {
  ENGINE_AUDIO_MAX_BYTES,
  EngineAudioIngestionService,
  isMp3Bytes,
  isPcmWavBytes,
} from './engine-audio-ingestion.service';

/** A mono 16-bit PCM WAV: what the review page writes from a wiki clip. */
const wav = (options: { format?: number; bits?: number } = {}) => {
  const samples = 400;
  const bytes = Buffer.alloc(44 + samples * 2);
  bytes.write('RIFF', 0, 'ascii');
  bytes.writeUInt32LE(36 + samples * 2, 4);
  bytes.write('WAVE', 8, 'ascii');
  bytes.write('fmt ', 12, 'ascii');
  bytes.writeUInt32LE(16, 16);
  bytes.writeUInt16LE(options.format ?? 1, 20);
  bytes.writeUInt16LE(1, 22);
  bytes.writeUInt32LE(44100, 24);
  bytes.writeUInt32LE(44100 * 2, 28);
  bytes.writeUInt16LE(2, 32);
  bytes.writeUInt16LE(options.bits ?? 16, 34);
  bytes.write('data', 36, 'ascii');
  bytes.writeUInt32LE(samples * 2, 40);
  return bytes;
};

const mp3 = () => {
  // Two MPEG1 Layer III frames, 128 kbps / 44.1 kHz, 417 bytes each.
  const bytes = Buffer.alloc(834);
  for (const at of [0, 417]) {
    bytes[at] = 0xff;
    bytes[at + 1] = 0xfb;
    bytes[at + 2] = 0x90;
    bytes[at + 3] = 0x00;
  }
  return bytes;
};

describe('engine audio ingestion', () => {
  it('accepts MP3 frames and rejects a filename-shaped fake', () => {
    expect(isMp3Bytes(mp3())).toBe(true);
    // MPEG2 Layer III at 64 kbps / 22.05 kHz uses 208-byte frames.
    const mpeg2 = Buffer.alloc(416);
    for (const at of [0, 208]) {
      mpeg2[at] = 0xff;
      mpeg2[at + 1] = 0xf3;
      mpeg2[at + 2] = 0x80;
    }
    expect(isMp3Bytes(mpeg2)).toBe(true);
    expect(isMp3Bytes(Buffer.from('ID3 this is not audio'))).toBe(false);
    expect(isMp3Bytes(Buffer.alloc(834))).toBe(false);
  });

  it('stores verified audio through durable content-addressed storage', async () => {
    const saveContentAddressed = jest.fn(async () => ({
      url: '/uploads/world-content/content-items/engine-test.mp3',
      sha256: 'a'.repeat(64),
      objectKey: 'world-content/content-items/engine-test.mp3',
      mirrored: true,
      reusedLocalFile: false,
    }));
    const service = new EngineAudioIngestionService(
      { get: () => undefined } as never,
      { saveContentAddressed } as never,
    );
    const result = await service.ingestBytes(mp3());
    expect(result).toMatchObject({
      status: 'resolved',
      asset: { mimetype: 'audio/mpeg' },
      rights: { status: 'UNKNOWN', source: 'unrecorded' },
    });
    expect(saveContentAddressed).toHaveBeenCalledWith(
      expect.any(Buffer),
      expect.objectContaining({
        extension: '.mp3',
        mimetype: 'audio/mpeg',
        requireObjectStorage: true,
      }),
    );
  });

  it('rejects oversized and invalid bytes before storage', async () => {
    const saveContentAddressed = jest.fn();
    const service = new EngineAudioIngestionService(
      { get: () => undefined } as never,
      { saveContentAddressed } as never,
    );
    await expect(
      service.ingestBytes(Buffer.alloc(ENGINE_AUDIO_MAX_BYTES + 1)),
    ).resolves.toMatchObject({
      status: 'failed',
      failureReason: 'AUDIO_SIZE_INVALID',
    });
    await expect(service.ingestBytes(Buffer.alloc(834))).resolves.toMatchObject(
      {
        status: 'failed',
        failureReason: 'AUDIO_BYTES_INVALID',
      },
    );
    expect(saveContentAddressed).not.toHaveBeenCalled();
  });

  it('accepts a 16-bit PCM WAV and nothing merely shaped like one (D-130)', () => {
    expect(isPcmWavBytes(wav())).toBe(true);
    expect(isPcmWavBytes(wav({ format: 3 }))).toBe(false);
    expect(isPcmWavBytes(wav({ bits: 8 }))).toBe(false);
    expect(
      isPcmWavBytes(Buffer.from('RIFF....WAVEnot a real file at all here')),
    ).toBe(false);
    expect(isPcmWavBytes(mp3())).toBe(false);
  });

  it('stores a WAV as a WAV', async () => {
    const saveContentAddressed = jest.fn(async () => ({
      url: '/uploads/world-content/content-items/engine-test.wav',
      sha256: 'b'.repeat(64),
      objectKey: 'world-content/content-items/engine-test.wav',
      mirrored: true,
      reusedLocalFile: false,
    }));
    const service = new EngineAudioIngestionService(
      { get: () => undefined } as never,
      { saveContentAddressed } as never,
    );
    const result = await service.ingestBytes(wav());
    expect(result).toMatchObject({
      status: 'resolved',
      asset: { mimetype: 'audio/wav' },
    });
    expect(saveContentAddressed).toHaveBeenCalledWith(
      expect.any(Buffer),
      expect.objectContaining({ extension: '.wav', mimetype: 'audio/wav' }),
    );
  });
});
