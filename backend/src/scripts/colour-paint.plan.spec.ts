import { planColourPaint } from './colour-paint.plan';

const picture = '/uploads/a.png';
const item = (id: string, over: Record<string, unknown> = {}) => ({
  _id: id,
  media: { type: 'image', assets: [{ url: picture }] },
  mechanicPayload: { closestSlider: { mode: 'colour-hue', min: 0, max: 360 } },
  ...over,
});

describe('planColourPaint', () => {
  it('writes an approval onto the question it was given for', () => {
    expect(planColourPaint([item('a')], { a: { picture } })).toEqual({
      write: [{ id: 'a', paint: { picture } }],
      unchanged: [],
      refused: [],
      absent: [],
    });
  });

  it('refuses one whose picture has since changed, or whose outline is broken', () => {
    const plan = planColourPaint([item('a'), item('b')], {
      a: { picture: '/uploads/old.png' },
      b: { picture, outline: [[[0, 0]]] },
    });
    expect(plan.write).toEqual([]);
    expect(plan.refused).toEqual(['a', 'b']);
  });

  it('leaves alone what is already there and names what is not in this database', () => {
    const done = item('a', {
      mechanicPayload: {
        closestSlider: {
          mode: 'colour-hue',
          min: 0,
          max: 360,
          paint: { picture },
        },
      },
    });
    const plan = planColourPaint([done], { a: { picture }, z: { picture } });
    expect(plan).toEqual({
      write: [],
      unchanged: ['a'],
      refused: [],
      absent: ['z'],
    });
  });
});
