import { deflateSync } from 'node:zlib';
import { inspectImageBytes } from '../../../infrastructure/media/image-bytes.inspector';
import type { BinaryMask2D } from './odd-piece-mask-geometry';
import {
  compositeMaskedEditRgba,
  decodeMaskPng,
  decodePng,
  encodePng,
  resizeBinaryMaskNearest,
  resizeRgbaBilinear,
  RgbaImage,
} from './pixel-lock-compositor';

const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function testCrc32(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    c ^= buf[i];
    for (let k = 0; k < 8; k += 1) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type: string, data: Buffer): Buffer {
  const out = Buffer.allocUnsafe(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 4, 'latin1');
  data.copy(out, 8);
  out.writeUInt32BE(testCrc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}

function paeth(a: number, b: number, c: number): number {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

/**
 * Helper that builds a valid 8-bit PNG with arbitrary colorType (0, 2, 4, 6)
 * and per-row scanline filter types (0..4) to thoroughly test `decodePng`.
 */
function buildCustomPng(
  width: number,
  height: number,
  colorType: 0 | 2 | 4 | 6,
  rawPixels: Uint8Array,
  rowFilters: number[],
): Buffer {
  const bpp =
    colorType === 0 ? 1 : colorType === 2 ? 3 : colorType === 4 ? 2 : 4;
  const stride = width * bpp;
  const scanlines = Buffer.allocUnsafe(height * (1 + stride));

  for (let y = 0; y < height; y += 1) {
    const filter = rowFilters[y % rowFilters.length];
    const dstRow = y * (1 + stride);
    scanlines[dstRow] = filter;
    for (let x = 0; x < stride; x += 1) {
      const cur = rawPixels[y * stride + x];
      const a = x >= bpp ? rawPixels[y * stride + x - bpp] : 0;
      const b = y > 0 ? rawPixels[(y - 1) * stride + x] : 0;
      const c =
        y > 0 && x >= bpp ? rawPixels[(y - 1) * stride + x - bpp] : 0;

      let filtered: number;
      if (filter === 0) filtered = cur;
      else if (filter === 1) filtered = (cur - a) & 0xff;
      else if (filter === 2) filtered = (cur - b) & 0xff;
      else if (filter === 3) filtered = (cur - ((a + b) >> 1)) & 0xff;
      else filtered = (cur - paeth(a, b, c)) & 0xff;

      scanlines[dstRow + 1 + x] = filtered;
    }
  }

  const ihdr = Buffer.allocUnsafe(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = colorType;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  return Buffer.concat([
    PNG_SIG,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', deflateSync(scanlines)),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

function makeSolidRgba(
  width: number,
  height: number,
  r: number,
  g: number,
  b: number,
  a = 255,
): RgbaImage {
  const data = new Uint8Array(width * height * 4);
  for (let i = 0; i < width * height; i += 1) {
    data[i * 4] = r;
    data[i * 4 + 1] = g;
    data[i * 4 + 2] = b;
    data[i * 4 + 3] = a;
  }
  return { width, height, data };
}

function makeRectMask(
  width: number,
  height: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
): BinaryMask2D {
  const data = new Uint8Array(width * height);
  for (let y = y0; y < y1; y += 1) {
    for (let x = x0; x < x1; x += 1) {
      data[y * width + x] = 1;
    }
  }
  return { width, height, data };
}

describe('pixel-lock-compositor', () => {
  describe('PNG codec (encodePng / decodePng / decodeMaskPng)', () => {
    it('round-trips an RGBA image bit-identically and passes inspectImageBytes', () => {
      const width = 17;
      const height = 13;
      const data = new Uint8Array(width * height * 4);
      for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
          const i = (y * width + x) * 4;
          data[i] = (x * 15) & 0xff;
          data[i + 1] = (y * 19) & 0xff;
          data[i + 2] = ((x + y) * 11) & 0xff;
          data[i + 3] = (200 + x) & 0xff;
        }
      }

      const encoded = encodePng({ width, height, data });
      const inspected = inspectImageBytes(encoded);
      expect(inspected).toEqual({
        format: 'png',
        mimetype: 'image/png',
        extension: '.png',
        width,
        height,
        byteLength: encoded.length,
      });

      const decoded = decodePng(encoded);
      expect(decoded.width).toBe(width);
      expect(decoded.height).toBe(height);
      expect(Buffer.from(decoded.data).equals(Buffer.from(data))).toBe(true);
    });

    it('decodes all 5 PNG scanline filters (None, Sub, Up, Average, Paeth) for RGBA', () => {
      const width = 12;
      const height = 10;
      const raw = new Uint8Array(width * height * 4);
      for (let i = 0; i < raw.length; i += 1) {
        raw[i] = (i * 37 + 13) & 0xff;
      }

      const png = buildCustomPng(width, height, 6, raw, [0, 1, 2, 3, 4]);
      const decoded = decodePng(png);
      expect(Buffer.from(decoded.data).equals(Buffer.from(raw))).toBe(true);
    });

    it('decodes 8-bit RGB (color type 2) with all filter types and sets alpha to 255', () => {
      const width = 9;
      const height = 7;
      const rawRgb = new Uint8Array(width * height * 3);
      for (let i = 0; i < rawRgb.length; i += 1) {
        rawRgb[i] = (i * 53 + 7) & 0xff;
      }

      const png = buildCustomPng(width, height, 2, rawRgb, [4, 3, 2, 1, 0]);
      const decoded = decodePng(png);

      for (let i = 0; i < width * height; i += 1) {
        expect(decoded.data[i * 4]).toBe(rawRgb[i * 3]);
        expect(decoded.data[i * 4 + 1]).toBe(rawRgb[i * 3 + 1]);
        expect(decoded.data[i * 4 + 2]).toBe(rawRgb[i * 3 + 2]);
        expect(decoded.data[i * 4 + 3]).toBe(255);
      }
    });

    it('decodes 8-bit Grayscale (color type 0) with all filter types', () => {
      const width = 10;
      const height = 8;
      const rawGray = new Uint8Array(width * height);
      for (let i = 0; i < rawGray.length; i += 1) {
        rawGray[i] = (i * 29) & 0xff;
      }

      const png = buildCustomPng(width, height, 0, rawGray, [0, 1, 2, 3, 4]);
      const decoded = decodePng(png);

      for (let i = 0; i < width * height; i += 1) {
        expect(decoded.data[i * 4]).toBe(rawGray[i]);
        expect(decoded.data[i * 4 + 1]).toBe(rawGray[i]);
        expect(decoded.data[i * 4 + 2]).toBe(rawGray[i]);
        expect(decoded.data[i * 4 + 3]).toBe(255);
      }
    });

    it('decodes a grayscale PNG mask via decodeMaskPng with thresholding', () => {
      const width = 6;
      const height = 6;
      const rawGray = new Uint8Array(width * height);
      for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
          rawGray[y * width + x] = x >= 2 && x < 4 && y >= 2 && y < 4 ? 240 : 20;
        }
      }
      const png = buildCustomPng(width, height, 0, rawGray, [0]);
      const mask = decodeMaskPng(png, 128);

      expect(mask.width).toBe(width);
      expect(mask.height).toBe(height);
      let fgCount = 0;
      for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
          const expected = x >= 2 && x < 4 && y >= 2 && y < 4 ? 1 : 0;
          expect(mask.data[y * width + x]).toBe(expected);
          fgCount += mask.data[y * width + x];
        }
      }
      expect(fgCount).toBe(4);
    });

    it('rejects malformed or truncated PNG buffers', () => {
      expect(() => decodePng(Buffer.from('not a png'))).toThrow();
      const valid = encodePng(makeSolidRgba(4, 4, 10, 20, 30));
      expect(() => decodePng(valid.subarray(0, valid.length - 10))).toThrow();
    });
  });

  describe('resizeRgbaBilinear', () => {
    it('returns an exact copy when target dimensions match source', () => {
      const src = makeSolidRgba(8, 6, 42, 99, 180, 255);
      const resized = resizeRgbaBilinear(src, 8, 6);
      expect(resized.width).toBe(8);
      expect(resized.height).toBe(6);
      expect(resized.data).not.toBe(src.data);
      expect(Buffer.from(resized.data).equals(Buffer.from(src.data))).toBe(true);
    });

    it('preserves uniform color across upscaling and downscaling', () => {
      const src = makeSolidRgba(10, 10, 123, 45, 67, 250);
      const up = resizeRgbaBilinear(src, 25, 17);
      const down = resizeRgbaBilinear(up, 5, 4);

      for (let i = 0; i < down.width * down.height; i += 1) {
        expect(down.data[i * 4]).toBe(123);
        expect(down.data[i * 4 + 1]).toBe(45);
        expect(down.data[i * 4 + 2]).toBe(67);
        expect(down.data[i * 4 + 3]).toBe(250);
      }
    });
  });

  describe('resizeBinaryMaskNearest', () => {
    it('returns the same mask when dimensions already match', () => {
      const mask = makeRectMask(20, 16, 4, 4, 12, 12);
      expect(resizeBinaryMaskNearest(mask, 20, 16)).toBe(mask);
    });

    it('scales mask dimensions with nearest-neighbour preserving crisp binary values', () => {
      const mask = makeRectMask(10, 8, 2, 2, 6, 6);
      const upscaled = resizeBinaryMaskNearest(mask, 20, 16);

      expect(upscaled.width).toBe(20);
      expect(upscaled.height).toBe(16);
      for (let y = 0; y < 16; y += 1) {
        for (let x = 0; x < 20; x += 1) {
          const expected = x >= 4 && x < 12 && y >= 4 && y < 12 ? 1 : 0;
          expect(upscaled.data[y * 20 + x]).toBe(expected);
        }
      }
    });
  });

  describe('compositeMaskedEditRgba', () => {
    it('guarantees 0 pixel drift strictly outside (mask + feather) and smooth blend at boundary', () => {
      const width = 40;
      const height = 40;
      const original = makeSolidRgba(width, height, 20, 40, 60, 255);
      const edited = makeSolidRgba(width, height, 220, 200, 180, 255);
      const mask = makeRectMask(width, height, 12, 12, 28, 28);
      const featherRadiusPx = 3;

      const result = compositeMaskedEditRgba(original, edited, mask, {
        featherRadiusPx,
      });

      expect(result.width).toBe(width);
      expect(result.height).toBe(height);

      // Every pixel strictly outside [12 - 3, 27 + 3] = [9, 30] must be 100% bit-identical to original
      for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
          const idx = (y * width + x) * 4;
          const outsideBand =
            x < 12 - featherRadiusPx ||
            x >= 28 + featherRadiusPx ||
            y < 12 - featherRadiusPx ||
            y >= 28 + featherRadiusPx;

          if (outsideBand) {
            expect(result.data[idx]).toBe(20);
            expect(result.data[idx + 1]).toBe(40);
            expect(result.data[idx + 2]).toBe(60);
            expect(result.data[idx + 3]).toBe(255);
          }

          const deepInside =
            x >= 12 + featherRadiusPx &&
            x < 28 - featherRadiusPx &&
            y >= 12 + featherRadiusPx &&
            y < 28 - featherRadiusPx;

          if (deepInside) {
            expect(result.data[idx]).toBe(220);
            expect(result.data[idx + 1]).toBe(200);
            expect(result.data[idx + 2]).toBe(180);
            expect(result.data[idx + 3]).toBe(255);
          }
        }
      }

      // Boundary pixel at (12, 20) should be smoothly blended strictly between 20 and 220
      const edgeIdx = (20 * width + 12) * 4;
      expect(result.data[edgeIdx]).toBeGreaterThan(20);
      expect(result.data[edgeIdx]).toBeLessThan(220);
    });

    it('auto-resizes mismatched edited and mask dimensions while preserving 0 outside drift', () => {
      const original = makeSolidRgba(40, 40, 15, 25, 35, 255);
      // Edited image returned at different resolution (e.g. 60x50)
      const edited = makeSolidRgba(60, 50, 240, 120, 60, 255);
      // Mask provided at half resolution (20x20) covering [6..14, 6..14] -> [12..28, 12..28]
      const mask = makeRectMask(20, 20, 6, 6, 14, 14);

      const result = compositeMaskedEditRgba(original, edited, mask, {
        featherRadiusPx: 2,
      });

      expect(result.width).toBe(40);
      expect(result.height).toBe(40);

      // Corner (0, 0) must be bit-identical to original
      expect(result.data[0]).toBe(15);
      expect(result.data[1]).toBe(25);
      expect(result.data[2]).toBe(35);
      expect(result.data[3]).toBe(255);

      // Center (20, 20) must be 100% edited
      const centerIdx = (20 * 40 + 20) * 4;
      expect(result.data[centerIdx]).toBe(240);
      expect(result.data[centerIdx + 1]).toBe(120);
      expect(result.data[centerIdx + 2]).toBe(60);
      expect(result.data[centerIdx + 3]).toBe(255);
    });
  });
});
