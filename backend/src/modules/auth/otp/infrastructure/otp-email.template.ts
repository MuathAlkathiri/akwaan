/**
 * The Akwaan sign-in email, in the site's look: the charcoal page, both teams'
 * characters standing on one flat card, the code in gold. Transactional only.
 *
 * - The code is ONE gold box of real text with spaced digits, `dir="ltr"`, so
 *   a tap selects and copies it as plain digits. A single cell cannot wrap
 *   across lines the way six separate boxes once did on a phone.
 * - Dark in every mode, so there is one set of colours and nothing to swap.
 *   Some clients still recolour a dark email (Gmail on iPhone turns it light):
 *   backgrounds and text are plain colours so they turn together, and the
 *   pictures are outlined in ink so they read on either ground.
 * - Email clients are not browsers: table layout, inline styles, a system
 *   Arabic font stack, and nothing that depends on a picture loading (the
 *   logo's alt text is the brand name; the characters have none). Outlook
 *   desktop drops the rounded corners and keeps the rest.
 * - The pictures come from `frontend/scripts/make-brand-images.mjs`. A redrawn
 *   one needs a new file name: old emails still load the old file, and mail
 *   apps keep their copy.
 */

const BRAND = 'أكوان';

/** Where the pictures are served from. Public files of playakwaan.com. */
export const OTP_EMAIL_ASSETS = {
  logo: 'https://playakwaan.com/brand/email-logo-charcoal.png',
  team: 'https://playakwaan.com/brand/email-team.png',
} as const;

/** The site's `--look-*` colours. */
const COLORS = {
  page: '#2B2B31',
  card: '#393941',
  text: '#FFFFFF',
  muted: '#D9D9E0',
  gold: '#EFCF8E',
  ink: '#1B173B',
} as const;

const FONT_STACK =
  "Tahoma, 'Segoe UI', 'Geeza Pro', 'Noto Sans Arabic', Arial, sans-serif";

export function otpEmailSubject(): string {
  // No code in the subject: subjects show on lock screens and sync to devices
  // the recipient may not control.
  return `رمز الدخول إلى ${BRAND}`;
}

/** Inbox preview line. Deliberately excludes the code, for the same reason. */
export function otpEmailPreheader(expiresInSeconds: number): string {
  return `رمز الدخول إلى ${BRAND} صالح لمدة ${minutesLabel(expiresInSeconds)}`;
}

function minutesLabel(expiresInSeconds: number): string {
  const minutes = Math.max(1, Math.round(expiresInSeconds / 60));
  if (minutes === 1) return 'دقيقة واحدة';
  if (minutes === 2) return 'دقيقتين';
  if (minutes <= 10) return `${minutes} دقائق`;
  return `${minutes} دقيقة`;
}

export function otpEmailText(code: string, expiresInSeconds: number): string {
  return [
    `رمز الدخول إلى ${BRAND}`,
    '',
    `رمزك هو: ${code}`,
    '',
    `ينتهي هذا الرمز خلال ${minutesLabel(expiresInSeconds)}.`,
    '',
    'إذا لم تطلب هذا الرمز، تجاهل هذه الرسالة.',
    '',
    `© ${BRAND}`,
  ].join('\n');
}

export function otpEmailHtml(code: string, expiresInSeconds: number): string {
  const expiry = minutesLabel(expiresInSeconds);
  return `<!doctype html>
<html lang="ar" dir="rtl">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta http-equiv="Content-Type" content="text/html; charset=UTF-8" />
    <meta name="color-scheme" content="light dark" />
    <meta name="supported-color-schemes" content="light dark" />
    <title>${otpEmailSubject()}</title>
    <style>
      :root { color-scheme: light dark; supported-color-schemes: light dark; }
    </style>
  </head>
  <body bgcolor="${COLORS.page}" style="margin:0;padding:0;background-color:${COLORS.page};">
    <!-- Preview text: shown in the inbox list, hidden in the open message. -->
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">
      ${otpEmailPreheader(expiresInSeconds)}
    </div>
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%"
           bgcolor="${COLORS.page}" style="width:100%;background-color:${COLORS.page};margin:0;padding:0;">
      <tr>
        <td align="center" valign="top" style="padding:28px 12px 32px 12px;">
          <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="480"
                 align="center" dir="rtl" style="width:100%;max-width:480px;">
            <tr>
              <td align="center" style="padding:0 0 20px 0;font-family:${FONT_STACK};font-size:28px;font-weight:bold;color:${COLORS.text};">
                <img src="${OTP_EMAIL_ASSETS.logo}" width="130" alt="${BRAND}"
                     style="display:inline-block;width:130px;height:auto;border:0;outline:none;" />
              </td>
            </tr>
            <tr>
              <td align="center" valign="bottom" style="padding:0;font-size:0;line-height:0;">
                <img src="${OTP_EMAIL_ASSETS.team}" width="200" alt=""
                     style="display:block;width:200px;height:auto;margin:0 auto;border:0;outline:none;" />
              </td>
            </tr>
            <tr>
              <td align="center" bgcolor="${COLORS.card}"
                  style="background-color:${COLORS.card};border-radius:24px;padding:28px 16px;">
                <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
                  <tr>
                    <td align="center"
                        style="font-family:${FONT_STACK};font-size:24px;line-height:1.5;font-weight:bold;color:${COLORS.text};">
                      رمز الدخول الخاص بك
                    </td>
                  </tr>
                  <tr>
                    <td align="center" style="padding:18px 0;">
                      <!-- One cell of real text: selects and copies as plain digits. -->
                      <table role="presentation" cellpadding="0" cellspacing="0" border="0" dir="ltr" align="center"
                             style="margin:0 auto;border-collapse:separate;">
                        <tr>
                          <td dir="ltr" align="center" valign="middle" bgcolor="${COLORS.gold}"
                              style="background-color:${COLORS.gold};border-radius:16px;padding:14px 14px 14px 24px;
                                     font-family:Arial, Helvetica, sans-serif;font-size:38px;line-height:44px;font-weight:bold;
                                     letter-spacing:10px;color:${COLORS.ink};white-space:nowrap;">${code}</td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                  <tr>
                    <td align="center"
                        style="font-family:${FONT_STACK};font-size:16px;line-height:1.6;color:${COLORS.text};">
                      ينتهي هذا الرمز خلال ${expiry}
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td align="center"
                  style="padding:20px 12px 0 12px;font-family:${FONT_STACK};font-size:13px;line-height:1.8;color:${COLORS.muted};">
                إذا لم تطلب هذا الرمز، يمكنك تجاهل هذه الرسالة بأمان.
              </td>
            </tr>
            <tr>
              <td align="center"
                  style="padding:6px 12px 0 12px;font-family:${FONT_STACK};font-size:12px;line-height:1.8;color:${COLORS.muted};">
                © ${BRAND} · playakwaan.com&rlm; · support@playakwaan.com
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}
