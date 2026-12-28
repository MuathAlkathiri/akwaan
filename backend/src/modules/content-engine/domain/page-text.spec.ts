import { pageText, partsNaming } from './page-text';

describe('the text of a page', () => {
  it('is what a person reads, a block a line', () => {
    expect(
      pageText(`<!DOCTYPE html><html><head><title>Testa &amp; Co</title>
        <style>p{color:red}</style><script>var a = "<p>no</p>";</script></head>
        <body><!-- hidden --><h1>تيستا</h1><p>شركة <b>سويدية</b>
        قديمة&nbsp;جدًا.</p><div>5 < 6</div><svg><text>x</text></svg></body></html>`),
    ).toEqual({
      title: 'Testa & Co',
      text: 'تيستا\nشركة سويدية قديمة جدًا.\n5 < 6',
    });
  });

  it.each([
    ['<p>one<script>never closed'],
    ['<p>one<!-- never closed'],
    ['<p>one<a href="'],
  ])('ends quietly on broken HTML: %s', (html) => {
    expect(pageText(html).text).toBe('one');
  });

  it('reads a hostile page of a few megabytes in one pass', () => {
    const start = Date.now();
    pageText('<a "'.repeat(500_000));
    pageText('<'.repeat(1_000_000) + '>');
    pageText('<script>x</script>'.repeat(100_000));
    expect(Date.now() - start).toBeLessThan(4_000);
  });

  it('keeps the parts that name the thing', () => {
    const text = [
      'x'.repeat(900),
      'before',
      'تيستا شركة',
      'after',
      'y'.repeat(900),
    ].join('\n');
    expect(partsNaming(text, ['تيستا'], 200)).toBe('before\nتيستا شركة\nafter');
    expect(partsNaming(text, ['nothing'], 200)).toHaveLength(200);
  });

  it('does not end a tag at a mark inside its quotes', () => {
    expect(pageText('<p data-x="a > b" class=\'c>d\'>one</p>').text).toBe(
      'one',
    );
  });

  it('shows what is written about it, and not the page’s menu', () => {
    const about =
      'Testa is a clothing company that began in Sweden many long years ago.';
    const text = [
      ...Array.from({ length: 80 }, (_x, at) => `Testa menu ${at}`),
      about,
      ...Array.from({ length: 80 }, (_x, at) => `Other menu ${at}`),
    ].join('\n');
    expect(partsNaming(text, ['Testa'], 300)).toContain(about);
  });
});
