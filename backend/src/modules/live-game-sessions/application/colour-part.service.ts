import { Injectable } from '@nestjs/common';
import sharp from 'sharp';
import { LocalImageStorageService } from '../../../common/uploads/local-image-storage.service';
import { ChallengeAnswerMode } from '../../world-content/domain/world-content.constants';
import { ContentItemRepository } from '../../world-content/persistence/content-item.repository';
import {
  approvedColourPaint,
  ColourPartLayer,
  colourPartVersion,
} from '../domain/colour-part';
import { buildColourPartMask } from '../domain/colour-part-mask';

/** Longest side, in pixels: a phone draws the picture at most ~340 wide. */
const LAYER_SIDE = 480;
/** Pictures kept ready. A match has at most a few colour questions. */
const KEPT = 40;

type Layers = Record<ColourPartLayer, Buffer>;

/**
 * «تذكّر اللون»: the two layers a phone needs to paint the asked part itself.
 *
 * `picture` is the whole picture in grey; `cover` is the same picture with the
 * part cut out of it. The phone puts its colour under the first and the second
 * on top, so the colour shows through the part alone, with its light and shade,
 * and no slide needs the server. Both are grey in the file, not by a filter, so
 * holding a finger on the picture cannot bring the colour back.
 */
@Injectable()
export class ColourPartService {
  private readonly ready = new Map<string, Promise<Layers | null>>();

  constructor(
    private readonly items: ContentItemRepository,
    private readonly storage: LocalImageStorageService,
  ) {}

  async layer(
    itemId: string,
    version: string,
    layer: ColourPartLayer,
  ): Promise<Buffer | null> {
    const key = `${itemId}:${version}`;
    let layers = this.ready.get(key);
    if (!layers) {
      layers = this.compose(itemId, version);
      this.ready.set(key, layers);
      if (this.ready.size > KEPT)
        this.ready.delete(this.ready.keys().next().value!);
      // Nothing to show may only be a storage hiccup: do not remember it.
      const forget = () => this.ready.delete(key);
      layers.then((made) => made ?? forget(), forget);
    }
    return (await layers)?.[layer] ?? null;
  }

  private async compose(
    itemId: string,
    version: string,
  ): Promise<Layers | null> {
    const item = await this.items.findById(itemId);
    if (!item || colourPartVersion(item) !== version) return null;
    if (item.answerPayload.mode !== ChallengeAnswerMode.CLOSEST) return null;
    const paint = approvedColourPaint(item)!;
    const source = await this.storage.readByUrl(paint.picture);
    if (!source) return null;
    const { data, info } = await sharp(source.bytes)
      .rotate()
      .flatten({ background: '#ffffff' })
      .resize(LAYER_SIDE, LAYER_SIDE, { fit: 'inside' })
      .toColourspace('srgb')
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const { width, height } = info;
    const mask = buildColourPartMask({
      rgb: data,
      width,
      height,
      hue: item.answerPayload.correctValue,
      outline: paint.outline,
      spread: paint.spread,
      whole: paint.whole,
    });
    if (!mask) return null;
    const soft = await sharp(Buffer.from(mask), {
      raw: { width, height, channels: 1 },
    })
      .blur(1.2)
      .toColourspace('b-w')
      .raw()
      .toBuffer();
    const grey = Buffer.alloc(width * height * 3);
    const cover = Buffer.alloc(width * height * 4);
    for (let i = 0; i < width * height; i++) {
      const light = Math.round(
        0.3 * data[i * 3] + 0.59 * data[i * 3 + 1] + 0.11 * data[i * 3 + 2],
      );
      grey.fill(light, i * 3, i * 3 + 3);
      cover.fill(light, i * 4, i * 4 + 3);
      cover[i * 4 + 3] = 255 - soft[i];
    }
    const [picture, over] = await Promise.all([
      sharp(grey, { raw: { width, height, channels: 3 } })
        .webp({ quality: 82 })
        .toBuffer(),
      sharp(cover, { raw: { width, height, channels: 4 } })
        .webp({ quality: 82 })
        .toBuffer(),
    ]);
    return { picture, cover: over };
  }
}
