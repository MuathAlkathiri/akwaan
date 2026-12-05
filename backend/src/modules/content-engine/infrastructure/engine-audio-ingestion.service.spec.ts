import {
  ENGINE_AUDIO_MAX_BYTES,
  EngineAudioIngestionService,
  isMp3Bytes,
} from './engine-audio-ingestion.service';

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
});
