import { splitTop5Figure } from './top5-content';

describe('splitTop5Figure', () => {
  it('moves a parenthesised figure out of the label', () => {
    expect(splitTop5Figure({ label: 'ليونيل ميسي (474 هدفًا)' })).toEqual({
      label: 'ليونيل ميسي',
      valueLabel: '474 هدفًا',
    });
    expect(
      splitTop5Figure({ label: 'ليونيل ميسي - الأرجنتين (520 مباراة)' }),
    ).toEqual({ label: 'ليونيل ميسي - الأرجنتين', valueLabel: '520 مباراة' });
  });

  it('writes the figure in 0-9 digits', () => {
    expect(splitTop5Figure({ label: 'بوفون (٢٩٩ مباراة)' })).toEqual({
      label: 'بوفون',
      valueLabel: '299 مباراة',
    });
  });

  it('keeps an item that already has its own figure as written', () => {
    expect(
      splitTop5Figure({ label: 'راؤول غونزاليس', valueLabel: ' 71 هدف ' }),
    ).toEqual({ label: 'راؤول غونزاليس', valueLabel: '71 هدف' });
  });

  it('leaves a label without a figure, or with words in brackets, alone', () => {
    expect(splitTop5Figure({ label: 'ريال مدريد' })).toEqual({
      label: 'ريال مدريد',
    });
    expect(splitTop5Figure({ label: 'رونالدو (البرازيلي)' })).toEqual({
      label: 'رونالدو (البرازيلي)',
    });
  });
});
