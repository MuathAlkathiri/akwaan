import { ValidationPipe } from '@nestjs/common';
import {
  ContentItemMediaDto,
  ContentItemMetadataDto,
  ContentItemRevealMediaDto,
} from './content-item.dto';

const pipe = new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
});
const check = (metatype: unknown, value: unknown) =>
  pipe.transform(value, { type: 'body', metatype: metatype as never });

describe('a content item clip on the wire', () => {
  const clip = (durationMs: unknown) => ({
    type: 'video',
    assets: [{ url: '/uploads/clip.mp4', durationMs }],
  });

  it('keeps the length the upload reported', async () => {
    await expect(check(ContentItemMediaDto, clip(8_000))).resolves.toEqual(
      clip(8_000),
    );
  });

  it.each([0, -1, 1.5, '8000', 15_001])(
    'refuses a length of %p',
    async (durationMs) => {
      await expect(
        check(ContentItemMediaDto, clip(durationMs)),
      ).rejects.toThrow();
    },
  );

  it('lets a reveal sound run to a minute', async () => {
    const sound = (durationMs: number) => ({
      type: 'audio',
      assets: [{ url: '/uploads/whole.mp3', durationMs }],
    });
    await expect(
      check(ContentItemRevealMediaDto, sound(60_000)),
    ).resolves.toEqual(sound(60_000));
    await expect(
      check(ContentItemRevealMediaDto, sound(60_001)),
    ).rejects.toThrow();
    await expect(
      check(ContentItemRevealMediaDto, clip(15_001)),
    ).rejects.toThrow();
  });

  it('keeps a web link as the clip source and refuses anything else', async () => {
    const mediaSourceUrl = 'https://www.tiktok.com/@someone/video/1';
    await expect(
      check(ContentItemMetadataDto, { mediaSourceUrl }),
    ).resolves.toEqual({ mediaSourceUrl });
    for (const refused of ['javascript:alert(1)', 'tiktok', '/uploads/x']) {
      await expect(
        check(ContentItemMetadataDto, { mediaSourceUrl: refused }),
      ).rejects.toThrow();
    }
  });
});
