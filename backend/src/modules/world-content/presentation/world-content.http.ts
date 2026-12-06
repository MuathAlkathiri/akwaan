import { BadRequestException } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';

const MAX_ASSET_BYTES = 5 * 1024 * 1024;

export interface UploadedWorldContentAsset {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

/** Shared image upload rules for every World Content admin endpoint. */
export const worldContentAssetInterceptor = FileInterceptor('asset', {
  limits: { fileSize: MAX_ASSET_BYTES },
  fileFilter: (_request, file, callback) => {
    if (!/^image\/(jpe?g|png|webp)$/.test(file.mimetype)) {
      callback(
        new BadRequestException(
          'Asset must be a jpg, jpeg, png, or webp image',
        ),
        false,
      );
      return;
    }
    callback(null, true);
  },
});

const MAX_AUDIO_ASSET_BYTES = 10 * 1024 * 1024;

/**
 * Reference audio for audio questions (e.g. Closest «تقليد الصوت»). The storage
 * service re-checks the extension against the type, so this only screens out
 * anything that is not audio before the bytes are buffered.
 */
export const worldContentAudioInterceptor = FileInterceptor('asset', {
  limits: { fileSize: MAX_AUDIO_ASSET_BYTES },
  fileFilter: (_request, file, callback) => {
    if (!/^(audio\/|application\/ogg$|video\/webm$)/.test(file.mimetype)) {
      callback(
        new BadRequestException(
          'Audio must be an mp3, m4a, wav, ogg, or webm file',
        ),
        false,
      );
      return;
    }
    callback(null, true);
  },
});

/** The response envelope the admin client already expects. */
export async function envelope<T>(value: T | Promise<T>) {
  return { statusCode: 200, data: await value };
}
