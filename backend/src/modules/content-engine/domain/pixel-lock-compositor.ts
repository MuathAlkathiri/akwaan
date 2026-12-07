import { deflateSync, inflateSync } from 'node:zlib';
import type { BinaryMask2D } from './odd-piece-mask-geometry';

export interface RgbaImage {
  width: number;
  height: number;
  /** Tightly packed 8-bit RGBA pixels (length === width * height * 4). */
  data: Uint8Array;
}

export interface CompositeMaskedEditOptions {
  /** Feather radius in pixels around the mask boundary. Defaults to 3. */
  featherRadiusPx?: number;
}

const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buffer: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < buffer.length; i += 1) {
    c = CRC32_TABLE[(c ^ buffer[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function assertValidRgbaImage(image: RgbaImage, label: string): void {
  if (
    !Number.isInteger(image.width) ||
    !Number.isInteger(image.height) ||
    image.width <= 0 ||
    image.height <= 0
  ) {
    throw new Error(
      `${label} dimensions must be positive integers (got ${image.width}x${image.height})`,
    );
  }
  const expectedLength = image.width * image.height * 4;
  if (image.data.length !== expectedLength) {
    throw new Error(
      `${label} data length ${image.data.length} does not match ${image.width}x${image.height}x4 (${expectedLength})`,
    );
  }
}

function assertValidBinaryMask(mask: BinaryMask2D, label: string): void {
  if (
    !Number.isInteger(mask.width) ||
    !Number.isInteger(mask.height) ||
    mask.width <= 0 ||
    mask.height <= 0
  ) {
    throw new Error(
      `${label} dimensions must be positive integers (got ${mask.width}x${mask.height})`,
    );
  }
  const expectedLength = mask.width * mask.height;
  if (mask.data.length !== expectedLength) {
    throw new Error(
      `${label} data length ${mask.data.length} does not match ${mask.width}x${mask.height} (${expectedLength})`,
    );
  }
}

function clampByte(value: number): number {
  const rounded = Math.round(value);
  if (rounded <= 0) return 0;
  if (rounded >= 255) return 255;
  return rounded;
}

/** Resizes an RGBA image using bilinear interpolation with pixel-center mapping. */
export function resizeRgbaBilinear(
  src: RgbaImage,
  targetWidth: number,
  targetHeight: number,
): RgbaImage {
  assertValidRgbaImage(src, 'source image');
  if (
    !Number.isInteger(targetWidth) ||
    !Number.isInteger(targetHeight) ||
    targetWidth <= 0 ||
    targetHeight <= 0
  ) {
    throw new Error(
      `target dimensions must be positive integers (got ${targetWidth}x${targetHeight})`,
    );
  }

  if (src.width === targetWidth && src.height === targetHeight) {
    return {
      width: targetWidth,
      height: targetHeight,
      data: new Uint8Array(src.data),
    };
  }

  const out = new Uint8Array(targetWidth * targetHeight * 4);
  const srcW = src.width;
  const srcH = src.height;
  const srcData = src.data;

  for (let y = 0; y < targetHeight; y += 1) {
    const rawY = ((y + 0.5) * srcH) / targetHeight - 0.5;
    const clampedY = Math.max(0, Math.min(srcH - 1, rawY));
    const y0 = Math.floor(clampedY);
    const y1 = Math.min(y0 + 1, srcH - 1);
    const fy = clampedY - y0;
    const wy0 = 1 - fy;
    const wy1 = fy;

    for (let x = 0; x < targetWidth; x += 1) {
      const rawX = ((x + 0.5) * srcW) / targetWidth - 0.5;
      const clampedX = Math.max(0, Math.min(srcW - 1, rawX));
      const x0 = Math.floor(clampedX);
      const x1 = Math.min(x0 + 1, srcW - 1);
      const fx = clampedX - x0;
      const wx0 = 1 - fx;
      const wx1 = fx;

      const idx00 = (y0 * srcW + x0) * 4;
      const idx10 = (y0 * srcW + x1) * 4;
      const idx01 = (y1 * srcW + x0) * 4;
      const idx11 = (y1 * srcW + x1) * 4;

      const w00 = wx0 * wy0;
      const w10 = wx1 * wy0;
      const w01 = wx0 * wy1;
      const w11 = wx1 * wy1;

      const dstIdx = (y * targetWidth + x) * 4;
      for (let c = 0; c < 4; c += 1) {
        const value =
          srcData[idx00 + c] * w00 +
          srcData[idx10 + c] * w10 +
          srcData[idx01 + c] * w01 +
          srcData[idx11 + c] * w11;
        out[dstIdx + c] = clampByte(value);
      }
    }
  }

  return { width: targetWidth, height: targetHeight, data: out };
}

/**
 * Resizes a binary mask using nearest-neighbour sampling so mask edges stay
 * crisp (`0` or `1`) at the target image dimensions.
 */
export function resizeBinaryMaskNearest(
  src: BinaryMask2D,
  targetWidth: number,
  targetHeight: number,
): BinaryMask2D {
  assertValidBinaryMask(src, 'mask');
  if (
    !Number.isInteger(targetWidth) ||
    !Number.isInteger(targetHeight) ||
    targetWidth <= 0 ||
    targetHeight <= 0
  ) {
    throw new Error(
      `target dimensions must be positive integers (got ${targetWidth}x${targetHeight})`,
    );
  }
  if (src.width === targetWidth && src.height === targetHeight) {
    return src;
  }

  const out = new Uint8Array(targetWidth * targetHeight);
  const srcW = src.width;
  const srcH = src.height;
  const srcData = src.data;

  for (let y = 0; y < targetHeight; y += 1) {
    const srcY = Math.min(
      srcH - 1,
      Math.floor(((y + 0.5) * srcH) / targetHeight),
    );
    const srcRow = srcY * srcW;
    const dstRow = y * targetWidth;
    for (let x = 0; x < targetWidth; x += 1) {
      const srcX = Math.min(
        srcW - 1,
        Math.floor(((x + 0.5) * srcW) / targetWidth),
      );
      out[dstRow + x] = srcData[srcRow + srcX] > 0 ? 1 : 0;
    }
  }

  return { width: targetWidth, height: targetHeight, data: out };
}

function resizeBinaryMaskBilinear(
  src: BinaryMask2D,
  targetWidth: number,
  targetHeight: number,
): BinaryMask2D {
  if (src.width === targetWidth && src.height === targetHeight) {
    return src;
  }

  const out = new Uint8Array(targetWidth * targetHeight);
  const srcW = src.width;
  const srcH = src.height;
  const srcData = src.data;

  for (let y = 0; y < targetHeight; y += 1) {
    const rawY = ((y + 0.5) * srcH) / targetHeight - 0.5;
    const clampedY = Math.max(0, Math.min(srcH - 1, rawY));
    const y0 = Math.floor(clampedY);
    const y1 = Math.min(y0 + 1, srcH - 1);
    const fy = clampedY - y0;

    for (let x = 0; x < targetWidth; x += 1) {
      const rawX = ((x + 0.5) * srcW) / targetWidth - 0.5;
      const clampedX = Math.max(0, Math.min(srcW - 1, rawX));
      const x0 = Math.floor(clampedX);
      const x1 = Math.min(x0 + 1, srcW - 1);
      const fx = clampedX - x0;

      const v00 = srcData[y0 * srcW + x0] > 0 ? 1 : 0;
      const v10 = srcData[y0 * srcW + x1] > 0 ? 1 : 0;
      const v01 = srcData[y1 * srcW + x0] > 0 ? 1 : 0;
      const v11 = srcData[y1 * srcW + x1] > 0 ? 1 : 0;

      const value =
        v00 * (1 - fx) * (1 - fy) +
        v10 * fx * (1 - fy) +
        v01 * (1 - fx) * fy +
        v11 * fx * fy;

      out[y * targetWidth + x] = value >= 0.5 ? 1 : 0;
    }
  }

  return { width: targetWidth, height: targetHeight, data: out };
}

/**
 * Separable box blur of radius `r` on a binary mask.
 * Pixels strictly outside Chebyshev distance `r` from any foreground pixel
 * receive an exact 0.0 alpha, preserving bit-identity outside `(mask + feather)`.
 */
function buildFeatheredAlpha(
  mask: BinaryMask2D,
  featherRadiusPx: number,
): Float32Array {
  const { width, height, data } = mask;
  const total = width * height;
  const r = Math.max(0, Math.floor(featherRadiusPx));

  if (r === 0) {
    const alpha = new Float32Array(total);
    for (let i = 0; i < total; i += 1) {
      alpha[i] = data[i] > 0 ? 1 : 0;
    }
    return alpha;
  }

  const horiz = new Float32Array(total);
  const rowPrefix = new Float64Array(width + 1);

  for (let y = 0; y < height; y += 1) {
    const rowOffset = y * width;
    rowPrefix[0] = 0;
    for (let x = 0; x < width; x += 1) {
      rowPrefix[x + 1] = rowPrefix[x] + (data[rowOffset + x] > 0 ? 1 : 0);
    }
    for (let x = 0; x < width; x += 1) {
      const left = Math.max(0, x - r);
      const right = Math.min(width - 1, x + r);
      const sum = rowPrefix[right + 1] - rowPrefix[left];
      horiz[rowOffset + x] = sum === 0 ? 0 : sum / (right - left + 1);
    }
  }

  const alpha = new Float32Array(total);
  const colPrefix = new Float64Array(height + 1);

  for (let x = 0; x < width; x += 1) {
    colPrefix[0] = 0;
    for (let y = 0; y < height; y += 1) {
      colPrefix[y + 1] = colPrefix[y] + horiz[y * width + x];
    }
    for (let y = 0; y < height; y += 1) {
      const top = Math.max(0, y - r);
      const bottom = Math.min(height - 1, y + r);
      const sum = colPrefix[bottom + 1] - colPrefix[top];
      const value = sum === 0 ? 0 : sum / (bottom - top + 1);
      alpha[y * width + x] = value <= 0 ? 0 : value >= 1 ? 1 : value;
    }
  }

  return alpha;
}

/**
 * Pixel-lock compositor: blends `edited` onto `original` strictly within
 * `mask` + `featherRadiusPx`, leaving every pixel outside that band 100%
 * bit-identical to `original`.
 */
export function compositeMaskedEditRgba(
  original: RgbaImage,
  edited: RgbaImage,
  mask: BinaryMask2D,
  options: CompositeMaskedEditOptions = {},
): RgbaImage {
  assertValidRgbaImage(original, 'original image');
  assertValidRgbaImage(edited, 'edited image');
  assertValidBinaryMask(mask, 'mask');

  const featherRadiusPx = options.featherRadiusPx ?? 3;
  if (!Number.isFinite(featherRadiusPx) || featherRadiusPx < 0) {
    throw new Error(
      `featherRadiusPx must be a non-negative finite number (got ${featherRadiusPx})`,
    );
  }

  const { width, height } = original;
  const alignedEdited =
    edited.width === width && edited.height === height
      ? edited
      : resizeRgbaBilinear(edited, width, height);
  const alignedMask =
    mask.width === width && mask.height === height
      ? mask
      : resizeBinaryMaskBilinear(mask, width, height);

  const alphaMap = buildFeatheredAlpha(alignedMask, featherRadiusPx);
  const out = new Uint8Array(original.data.length);
  const origData = original.data;
  const editData = alignedEdited.data;
  const pixelCount = width * height;

  for (let i = 0; i < pixelCount; i += 1) {
    const a = alphaMap[i];
    const offset = i * 4;
    if (a <= 0) {
      out[offset] = origData[offset];
      out[offset + 1] = origData[offset + 1];
      out[offset + 2] = origData[offset + 2];
      out[offset + 3] = origData[offset + 3];
    } else if (a >= 1) {
      out[offset] = editData[offset];
      out[offset + 1] = editData[offset + 1];
      out[offset + 2] = editData[offset + 2];
      out[offset + 3] = editData[offset + 3];
    } else {
      const invA = 1 - a;
      out[offset] = clampByte(origData[offset] * invA + editData[offset] * a);
      out[offset + 1] = clampByte(
        origData[offset + 1] * invA + editData[offset + 1] * a,
      );
      out[offset + 2] = clampByte(
        origData[offset + 2] * invA + editData[offset + 2] * a,
      );
      out[offset + 3] = clampByte(
        origData[offset + 3] * invA + editData[offset + 3] * a,
      );
    }
  }

  return { width, height, data: out };
}

function paethPredictor(a: number, b: number, c: number): number {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

/**
 * Decodes an 8-bit non-interlaced PNG (color types 0 Grayscale, 2 RGB,
 * 4 Grayscale+Alpha, 6 RGBA) into an RGBA image using only Node built-ins.
 */
export function decodePng(buffer: Buffer): RgbaImage {
  if (!buffer || buffer.length < 33) {
    throw new Error('PNG buffer is too short');
  }
  if (!buffer.subarray(0, 8).equals(PNG_SIGNATURE)) {
    throw new Error('Invalid PNG signature');
  }

  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = -1;
  let sawIhdr = false;
  let sawIend = false;
  const idatChunks: Buffer[] = [];

  while (offset + 12 <= buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const type = buffer.toString('latin1', offset + 4, offset + 8);
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    const chunkEnd = dataEnd + 4;

    if (chunkEnd > buffer.length) {
      throw new Error(`PNG chunk ${type} is truncated`);
    }

    if (type === 'IHDR') {
      if (sawIhdr || length !== 13) {
        throw new Error('Malformed PNG IHDR chunk');
      }
      width = buffer.readUInt32BE(dataStart);
      height = buffer.readUInt32BE(dataStart + 4);
      bitDepth = buffer[dataStart + 8];
      colorType = buffer[dataStart + 9];
      const compression = buffer[dataStart + 10];
      const filter = buffer[dataStart + 11];
      const interlace = buffer[dataStart + 12];

      if (width <= 0 || height <= 0) {
        throw new Error(`Invalid PNG dimensions ${width}x${height}`);
      }
      if (bitDepth !== 8) {
        throw new Error(`Unsupported PNG bit depth: ${bitDepth} (expected 8)`);
      }
      if (compression !== 0 || filter !== 0) {
        throw new Error(
          `Unsupported PNG compression/filter method: ${compression}/${filter}`,
        );
      }
      if (interlace !== 0) {
        throw new Error('Interlaced PNGs are not supported');
      }
      sawIhdr = true;
    } else if (type === 'IDAT') {
      if (!sawIhdr) {
        throw new Error('PNG IDAT appeared before IHDR');
      }
      idatChunks.push(buffer.subarray(dataStart, dataEnd));
    } else if (type === 'IEND') {
      sawIend = true;
      break;
    }

    offset = chunkEnd;
  }

  if (!sawIhdr || !sawIend || idatChunks.length === 0) {
    throw new Error('Incomplete PNG stream (missing IHDR, IDAT, or IEND)');
  }

  let bytesPerPixel: number;
  switch (colorType) {
    case 0:
      bytesPerPixel = 1;
      break;
    case 2:
      bytesPerPixel = 3;
      break;
    case 4:
      bytesPerPixel = 2;
      break;
    case 6:
      bytesPerPixel = 4;
      break;
    default:
      throw new Error(
        `Unsupported PNG color type: ${colorType} (supported: 0, 2, 4, 6)`,
      );
  }

  const compressed = Buffer.concat(idatChunks);
  const inflated = inflateSync(compressed);
  const stride = width * bytesPerPixel;
  const expectedInflatedLength = height * (1 + stride);
  if (inflated.length !== expectedInflatedLength) {
    throw new Error(
      `Inflated PNG data length ${inflated.length} does not match expected ${expectedInflatedLength}`,
    );
  }

  const rgba = new Uint8Array(width * height * 4);
  const prevRow = new Uint8Array(stride);
  const curRow = new Uint8Array(stride);

  for (let y = 0; y < height; y += 1) {
    const rowStart = y * (1 + stride);
    const filterType = inflated[rowStart];
    const scanlineOffset = rowStart + 1;

    for (let x = 0; x < stride; x += 1) {
      const filt = inflated[scanlineOffset + x];
      const a = x >= bytesPerPixel ? curRow[x - bytesPerPixel] : 0;
      const b = y > 0 ? prevRow[x] : 0;
      const c = y > 0 && x >= bytesPerPixel ? prevRow[x - bytesPerPixel] : 0;

      let recon: number;
      switch (filterType) {
        case 0:
          recon = filt;
          break;
        case 1:
          recon = (filt + a) & 0xff;
          break;
        case 2:
          recon = (filt + b) & 0xff;
          break;
        case 3:
          recon = (filt + ((a + b) >> 1)) & 0xff;
          break;
        case 4:
          recon = (filt + paethPredictor(a, b, c)) & 0xff;
          break;
        default:
          throw new Error(`Unsupported PNG scanline filter type: ${filterType}`);
      }
      curRow[x] = recon;
    }

    const dstRowOffset = y * width * 4;
    if (colorType === 6) {
      rgba.set(curRow, dstRowOffset);
    } else if (colorType === 2) {
      for (let x = 0; x < width; x += 1) {
        const srcIdx = x * 3;
        const dstIdx = dstRowOffset + x * 4;
        rgba[dstIdx] = curRow[srcIdx];
        rgba[dstIdx + 1] = curRow[srcIdx + 1];
        rgba[dstIdx + 2] = curRow[srcIdx + 2];
        rgba[dstIdx + 3] = 255;
      }
    } else if (colorType === 0) {
      for (let x = 0; x < width; x += 1) {
        const g = curRow[x];
        const dstIdx = dstRowOffset + x * 4;
        rgba[dstIdx] = g;
        rgba[dstIdx + 1] = g;
        rgba[dstIdx + 2] = g;
        rgba[dstIdx + 3] = 255;
      }
    } else {
      // colorType === 4 (grayscale + alpha)
      for (let x = 0; x < width; x += 1) {
        const g = curRow[x * 2];
        const a = curRow[x * 2 + 1];
        const dstIdx = dstRowOffset + x * 4;
        rgba[dstIdx] = g;
        rgba[dstIdx + 1] = g;
        rgba[dstIdx + 2] = g;
        rgba[dstIdx + 3] = a;
      }
    }

    prevRow.set(curRow);
  }

  return { width, height, data: rgba };
}

function makePngChunk(type: string, data: Uint8Array): Buffer {
  const chunk = Buffer.allocUnsafe(12 + data.length);
  chunk.writeUInt32BE(data.length, 0);
  chunk.write(type, 4, 4, 'latin1');
  if (data.length > 0) {
    Buffer.from(data.buffer, data.byteOffset, data.byteLength).copy(chunk, 8);
  }
  const checksum = crc32(chunk.subarray(4, 8 + data.length));
  chunk.writeUInt32BE(checksum, 8 + data.length);
  return chunk;
}

/** Encodes an RGBA image as a standard 8-bit RGBA PNG buffer with CRC32 checksums. */
export function encodePng(image: RgbaImage): Buffer {
  assertValidRgbaImage(image, 'image');
  const { width, height, data } = image;

  const ihdr = Buffer.allocUnsafe(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type: RGBA
  ihdr[10] = 0; // compression: deflate
  ihdr[11] = 0; // filter: adaptive
  ihdr[12] = 0; // interlace: none

  const stride = width * 4;
  const raw = Buffer.allocUnsafe(height * (1 + stride));
  for (let y = 0; y < height; y += 1) {
    const dstOffset = y * (1 + stride);
    raw[dstOffset] = 0; // filter type 0 (None)
    const srcOffset = y * stride;
    raw.set(data.subarray(srcOffset, srcOffset + stride), dstOffset + 1);
  }

  const compressed = deflateSync(raw);

  return Buffer.concat([
    PNG_SIGNATURE,
    makePngChunk('IHDR', ihdr),
    makePngChunk('IDAT', compressed),
    makePngChunk('IEND', Buffer.alloc(0)),
  ]);
}

/**
 * Decodes a PNG image into a binary mask (`0` = background, `1` = foreground)
 * by thresholding alpha-weighted luminance against `threshold` (default 128).
 */
export function decodeMaskPng(buffer: Buffer, threshold = 128): BinaryMask2D {
  const rgba = decodePng(buffer);
  const pixelCount = rgba.width * rgba.height;
  const maskData = new Uint8Array(pixelCount);

  for (let i = 0; i < pixelCount; i += 1) {
    const offset = i * 4;
    const r = rgba.data[offset];
    const g = rgba.data[offset + 1];
    const b = rgba.data[offset + 2];
    const a = rgba.data[offset + 3];
    const luma = 0.299 * r + 0.587 * g + 0.114 * b;
    const effective = (luma * a) / 255;
    maskData[i] = effective >= threshold ? 1 : 0;
  }

  return { width: rgba.width, height: rgba.height, data: maskData };
}
