import {
  OTP_EMAIL_ASSETS,
  otpEmailHtml,
  otpEmailPreheader,
  otpEmailSubject,
  otpEmailText,
} from './otp-email.template';

const CODE = '123456';
const FIVE_MINUTES = 300;

const html = () => otpEmailHtml(CODE, FIVE_MINUTES);

describe('OTP email — the code', () => {
  it('is one gold box of real text, so it copies as plain digits', () => {
    const markup = html();
    // The whole code, contiguous, exactly once: one cell, not six.
    expect(markup.split(CODE)).toHaveLength(2);
    const cell = markup.slice(
      markup.lastIndexOf('<td', markup.indexOf(CODE)),
      markup.indexOf(CODE),
    );
    expect(cell).toContain('bgcolor="#EFCF8E"');
    expect(cell).toContain('dir="ltr"');
    expect(cell).toContain('white-space:nowrap');
    expect(cell).toContain('letter-spacing');
  });

  it('is never an image', () => {
    expect(html()).not.toMatch(/<img[^>]*alt="\d{6}"/);
  });

  it('uses no flexbox or grid', () => {
    const markup = html();
    expect(markup).not.toMatch(/display\s*:\s*(flex|grid)/);
  });
});

describe('OTP email — the new look', () => {
  it('is an RTL Arabic document laid out in tables', () => {
    const markup = html();
    expect(markup).toContain('<html lang="ar" dir="rtl">');
    expect(markup).toContain('role="presentation"');
  });

  it('lays a flat card on the charcoal page, with no outline or shadow', () => {
    const markup = html();
    expect(markup).toContain('bgcolor="#2B2B31"');
    expect(markup).toContain('bgcolor="#393941"');
    expect(markup).not.toMatch(/box-shadow/);
    expect(markup).not.toMatch(/border(-top)?:\s*[1-9]/);
  });

  it('shows the logo and the characters from playakwaan.com', () => {
    const markup = html();
    expect(markup).toContain(`src="${OTP_EMAIL_ASSETS.logo}"`);
    expect(markup).toContain(`src="${OTP_EMAIL_ASSETS.team}"`);
    for (const url of Object.values(OTP_EMAIL_ASSETS))
      expect(url.startsWith('https://playakwaan.com/brand/')).toBe(true);
  });

  it('never reuses a file name an older email loads', () => {
    for (const url of Object.values(OTP_EMAIL_ASSETS))
      expect(url).not.toMatch(/email-logo(-dark)?\.png$/);
  });

  it('reads the same with images blocked: the brand is the logo alt', () => {
    const images = html().match(/<img[^>]*>/g) ?? [];
    expect(images).toHaveLength(2);
    expect(images.filter((tag) => tag.includes('alt="أكوان"'))).toHaveLength(1);
    // The characters are decoration: no alt text, and no height to leave a hole.
    const team = images.find((tag) => tag.includes(OTP_EMAIL_ASSETS.team));
    expect(team).toContain('alt=""');
    expect(team).not.toMatch(/ height="/);
  });

  it('is dark in every mode, so no client has colours to swap', () => {
    const markup = html();
    expect(markup).toContain('content="light dark"');
    expect(markup).not.toContain('prefers-color-scheme');
  });

  it('says the code, when it ends and what to do if it was not asked for', () => {
    const markup = html();
    expect(markup).toContain('رمز الدخول الخاص بك');
    expect(markup).toContain('ينتهي هذا الرمز خلال 5 دقائق');
    expect(markup).toContain(
      'إذا لم تطلب هذا الرمز، يمكنك تجاهل هذه الرسالة بأمان.',
    );
    expect(markup).toContain(
      '© أكوان · playakwaan.com&rlm; · support@playakwaan.com',
    );
  });

  it('never asks the recipient to reply', () => {
    expect(html()).not.toContain('رد على');
  });
});

describe('OTP email — nothing to track', () => {
  it('has no links for click tracking to rewrite, no scripts, no pixels', () => {
    const markup = html();
    expect(markup).not.toContain('<a ');
    expect(markup).not.toContain('<script');
    expect(markup).not.toContain('http://');
    // The only addresses are the two hosted logos.
    const urls = markup.match(/https:\/\/[^"'\s)]+/g) ?? [];
    expect(new Set(urls)).toEqual(new Set(Object.values(OTP_EMAIL_ASSETS)));
  });

  it('adds no marketing or list headers to the body', () => {
    const markup = html();
    expect(markup.toLowerCase()).not.toContain('unsubscribe');
    expect(markup).not.toContain('utm_');
  });
});

describe('OTP email — subject, preheader and plain text', () => {
  it('keeps the code out of the subject', () => {
    const subject = otpEmailSubject();
    expect(subject).toBe('رمز الدخول إلى أكوان');
    expect(subject).not.toContain(CODE);
  });

  it('keeps the code out of the preheader', () => {
    const preheader = otpEmailPreheader(FIVE_MINUTES);
    expect(preheader).toContain('5 دقائق');
    expect(preheader).not.toContain(CODE);
  });

  it('provides a plain-text alternative carrying the code and expiry', () => {
    const text = otpEmailText(CODE, FIVE_MINUTES);
    expect(text).toContain(`رمزك هو: ${CODE}`);
    expect(text).toContain('ينتهي هذا الرمز خلال 5 دقائق.');
    expect(text).toContain('إذا لم تطلب هذا الرمز، تجاهل هذه الرسالة.');
    expect(text).not.toContain('<');
  });

  it('describes the real expiry rather than a hardcoded five minutes', () => {
    expect(otpEmailHtml(CODE, 600)).toContain('10 دقائق');
    expect(otpEmailText(CODE, 60)).toContain('دقيقة واحدة');
  });
});

describe('OTP email — secrets', () => {
  it('embeds no provider key or configuration', () => {
    const markup = html() + otpEmailText(CODE, FIVE_MINUTES);
    expect(markup).not.toContain('re_');
    expect(markup).not.toMatch(/RESEND|API_KEY|Bearer/i);
  });
});
