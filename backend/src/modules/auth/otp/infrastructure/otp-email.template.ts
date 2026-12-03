/**
 * The Akwaan sign-in email, in the 2026 identity (approved by Muath on
 * 2026-11-23: `claude/akwaan-site-pages-redesign-handoff.md`, «الإيميلات»).
 * Transactional only.
 *
 * - Lavender page, one white card with a navy border, the header logo as a
 *   hosted PNG, title, one line, the code, an expiry chip, a divider, a note
 *   and a footer. Dark mode: deep navy page, a navy card with a gold border
 *   and the light-on-dark logo, switched by `prefers-color-scheme` where the
 *   client supports it; the gold code box is the same in both.
 * - The code is ONE gold box of real text with spaced digits, `dir="ltr"`, so
 *   a tap selects and copies it as plain digits. A single cell cannot wrap
 *   across lines the way six separate boxes once did on a phone.
 * - Email clients are not browsers: table layout, inline styles, a system
 *   Arabic font stack, and nothing that depends on the logo loading (its alt
 *   text is the brand name). Outlook desktop drops shadows and large radii;
 *   the card still reads as a plain bordered box.
 */

const BRAND = 'أكوان';

/** Where the logos are served from. Public files of playakwaan.com. */
export const OTP_EMAIL_ASSETS = {
  logo: 'https://playakwaan.com/brand/email-logo.png',
  logoDark: 'https://playakwaan.com/brand/email-logo-dark.png',
} as const;

const COLORS = {
  page: '#F6F3FC',
  card: '#FFFFFF',
  navy: '#1B173B',
  gold: '#D6B36B',
  lavender: '#E9E3FA',
  muted: '#5F5A7A',
  rule: '#E4DFF2',
  darkPage: '#141130',
  darkCard: '#211C47',
  darkText: '#F5F1E8',
  darkMuted: '#BBB6CE',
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
      .logo-dark { display: none; }
      @media (prefers-color-scheme: dark) {
        .page { background-color: ${COLORS.darkPage} !important; }
        .card { background-color: ${COLORS.darkCard} !important; border-color: ${COLORS.gold} !important; }
        .text { color: ${COLORS.darkText} !important; }
        .muted { color: ${COLORS.darkMuted} !important; }
        .chip { background-color: #2E2760 !important; color: ${COLORS.darkText} !important; }
        .rule { border-top-color: #3A3466 !important; }
        .logo-light { display: none !important; }
        .logo-dark { display: inline-block !important; }
      }
    </style>
  </head>
  <body class="page" bgcolor="${COLORS.page}" style="margin:0;padding:0;background-color:${COLORS.page};">
    <!-- Preview text: shown in the inbox list, hidden in the open message. -->
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">
      ${otpEmailPreheader(expiresInSeconds)}
    </div>
    <table role="presentation" class="page" cellpadding="0" cellspacing="0" border="0" width="100%"
           bgcolor="${COLORS.page}" style="width:100%;background-color:${COLORS.page};margin:0;padding:0;">
      <tr>
        <td align="center" valign="top" style="padding:32px 12px;">
          <table role="presentation" class="card" cellpadding="0" cellspacing="0" border="0" width="600"
                 align="center" bgcolor="${COLORS.card}" dir="rtl"
                 style="width:100%;max-width:600px;background-color:${COLORS.card};border:3px solid ${COLORS.navy};
                        border-radius:24px;box-shadow:6px 8px 0 ${COLORS.navy};">
            <tr>
              <td align="center" style="padding:28px 24px 4px 24px;">
                <img class="logo-light" src="${OTP_EMAIL_ASSETS.logo}" width="140" alt="${BRAND}"
                     style="display:inline-block;width:140px;max-width:140px;height:auto;border:0;outline:none;" />
                <img class="logo-dark" src="${OTP_EMAIL_ASSETS.logoDark}" width="140" alt="${BRAND}"
                     style="display:none;width:140px;max-width:140px;height:auto;border:0;outline:none;" />
              </td>
            </tr>
            <tr>
              <td class="text" align="center"
                  style="padding:12px 24px 0 24px;font-family:${FONT_STACK};font-size:22px;font-weight:bold;color:${COLORS.navy};">
                رمز الدخول الخاص بك
              </td>
            </tr>
            <tr>
              <td class="muted" align="center"
                  style="padding:8px 24px 0 24px;font-family:${FONT_STACK};font-size:15px;line-height:1.8;color:${COLORS.muted};">
                استخدم هذا الرمز لإكمال تسجيل الدخول إلى ${BRAND}.
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:22px 16px 0 16px;">
                <!-- One cell of real text: selects and copies as plain digits. -->
                <table role="presentation" cellpadding="0" cellspacing="0" border="0" dir="ltr" align="center"
                       style="margin:0 auto;border-collapse:separate;">
                  <tr>
                    <td dir="ltr" align="center" valign="middle" bgcolor="${COLORS.gold}"
                        style="background-color:${COLORS.gold};border:3px solid ${COLORS.navy};border-radius:16px;
                               padding:14px 12px 14px 22px;font-family:'Courier New', Courier, monospace;font-size:34px;
                               line-height:40px;font-weight:bold;letter-spacing:10px;color:${COLORS.navy};
                               white-space:nowrap;">${code}</td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:18px 24px 0 24px;">
                <span class="chip"
                      style="display:inline-block;background-color:${COLORS.lavender};color:${COLORS.navy};border-radius:999px;
                             padding:6px 14px;font-family:${FONT_STACK};font-size:13px;font-weight:bold;">
                  ينتهي هذا الرمز خلال ${expiry}
                </span>
              </td>
            </tr>
            <tr>
              <td style="padding:26px 24px 0 24px;">
                <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
                  <tr><td class="rule" style="border-top:1px solid ${COLORS.rule};font-size:0;line-height:0;">&nbsp;</td></tr>
                </table>
              </td>
            </tr>
            <tr>
              <td class="muted" align="center"
                  style="padding:18px 24px 0 24px;font-family:${FONT_STACK};font-size:13px;line-height:1.8;color:${COLORS.muted};">
                إذا لم تطلب هذا الرمز، يمكنك تجاهل هذه الرسالة بأمان.
              </td>
            </tr>
            <tr>
              <td class="muted" align="center"
                  style="padding:14px 24px 28px 24px;font-family:${FONT_STACK};font-size:12px;color:${COLORS.muted};">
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
