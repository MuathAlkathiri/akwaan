import { colourPartUrls, colourPartVersion } from './colour-part';

const picture = '/uploads/world-content/content-items/engine-ab.png';
const question = (paint?: unknown, url = picture, correctValue = 212) => ({
  media: { type: 'image', assets: [{ url }] },
  answerPayload: { mode: 'closest', correctValue },
  mechanicPayload: {
    closestSlider: { mode: 'colour-hue', min: 0, max: 360, paint },
  },
});

describe('colourPartVersion', () => {
  it('names a picture somebody approved', () => {
    expect(colourPartVersion(question({ picture }))).toMatch(/^[0-9a-f]{12}$/);
  });

  it('is empty for a question nobody approved', () => {
    expect(colourPartVersion(question())).toBeNull();
    expect(colourPartVersion(question(null))).toBeNull();
  });

  it('lapses when the picture is replaced after it was approved', () => {
    expect(
      colourPartVersion(question({ picture }, '/uploads/other.png')),
    ).toBeNull();
  });

  it('refuses a broken outline instead of painting the wrong thing', () => {
    for (const outline of [
      'x',
      [
        [
          [0, 0],
          [1, 1],
        ],
      ],
      [
        [
          [0, 0],
          [1, 0],
          [2, 1],
        ],
      ],
      [
        [
          [0, 0],
          [1, 0],
          ['1', 1],
        ],
      ],
    ])
      expect(colourPartVersion(question({ picture, outline }))).toBeNull();
  });

  it('changes with the outline and never with the answer', () => {
    const outline = [
      [
        [0, 0],
        [1, 0],
        [1, 1],
      ],
    ];
    const plain = colourPartVersion(question({ picture }));
    expect(colourPartVersion(question({ picture, outline }))).not.toBe(plain);
    expect(colourPartVersion(question({ picture }, picture, 40))).toBe(plain);
  });

  it('only concerns colour questions', () => {
    const number = question({ picture });
    number.mechanicPayload.closestSlider.mode = 'numeric-range';
    expect(colourPartVersion(number)).toBeNull();
  });
});

it('addresses both layers by question and version alone', () => {
  expect(colourPartUrls('q1', 'abc')).toEqual({
    picture: '/colour-parts/q1/abc/picture.webp',
    cover: '/colour-parts/q1/abc/cover.webp',
  });
});
