import { buildColourPartMask } from './colour-part-mask';

type Rgb = [number, number, number];
const GREY: Rgb = [128, 128, 128];
const BLUE: Rgb = [20, 90, 220]; // hue 219
const PALE_BLUE: Rgb = [170, 190, 215]; // hue 213, washed out

/** A 40×40 picture painted by a function of the pixel. */
function picture(at: (x: number, y: number) => Rgb) {
  const width = 40;
  const height = 40;
  const rgb = Buffer.alloc(width * height * 3);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) rgb.set(at(x, y), (y * width + x) * 3);
  return { rgb, width, height };
}
const inside = (x: number, y: number, [l, t, r, b]: number[]) =>
  x >= l && x < r && y >= t && y < b;

describe('buildColourPartMask', () => {
  it('covers the part of the asked hue and nothing else', () => {
    const mask = buildColourPartMask({
      ...picture((x, y) => (inside(x, y, [5, 5, 20, 20]) ? BLUE : GREY)),
      hue: 219,
    })!;
    expect(mask[10 * 40 + 10]).toBe(255);
    expect(mask[30 * 40 + 30]).toBe(0);
  });

  it('meets the hue across the red seam of the wheel', () => {
    const mask = buildColourPartMask({
      ...picture(() => [220, 20, 35]), // hue 356
      hue: 4,
    })!;
    expect(mask[10 * 40 + 10]).toBe(255);
  });

  it('drops stray specks', () => {
    const mask = buildColourPartMask({
      ...picture((x, y) =>
        inside(x, y, [5, 5, 20, 20]) || (x === 35 && y === 35) ? BLUE : GREY,
      ),
      hue: 219,
    })!;
    expect(mask[35 * 40 + 35]).toBe(0);
  });

  it('keeps to the outline when the same hue is elsewhere too', () => {
    const mask = buildColourPartMask({
      ...picture(() => BLUE),
      hue: 219,
      outline: [
        [
          [0, 0],
          [0.5, 0],
          [0.5, 1],
          [0, 1],
        ],
      ],
    })!;
    expect(mask[20 * 40 + 8]).toBe(255);
    expect(mask[20 * 40 + 32]).toBe(0);
  });

  it('reaches the paler shades of the part, inside an outline only', () => {
    const shaded = picture((x) => (x < 20 ? BLUE : PALE_BLUE));
    const whole: [number, number][][] = [
      [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ],
    ];
    expect(buildColourPartMask({ ...shaded, hue: 219 })![20 * 40 + 30]).toBe(0);
    expect(
      buildColourPartMask({ ...shaded, hue: 219, outline: whole })![
        20 * 40 + 30
      ],
    ).toBe(255);
  });

  it('takes the whole outline when it was drawn by hand', () => {
    const mask = buildColourPartMask({
      ...picture(() => GREY),
      hue: 219,
      whole: true,
      outline: [
        [
          [0, 0],
          [0.5, 0],
          [0.5, 1],
          [0, 1],
        ],
      ],
    })!;
    expect(mask[20 * 40 + 8]).toBe(255);
    expect(mask[20 * 40 + 32]).toBe(0);
  });

  it('gives nothing when the hue is not in the picture', () => {
    expect(
      buildColourPartMask({ ...picture(() => GREY), hue: 219 }),
    ).toBeNull();
  });
});
