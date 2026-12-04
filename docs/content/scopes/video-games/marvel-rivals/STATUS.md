# STATUS — video-games / marvel-rivals

- **الفرع:** `scope/video-games-marvel-rivals` من `origin/staging` 9fe3732a (بعد #261).
- **المهمة:** DAY-PLAN الخطوة 2: دفعة 20 لكل تحدٍّ نشط، مراجعة كل سؤال، ثم إقفال السكوب.
- **البداية:** 2026-12-05 01:09 (توقيت الرياض).
- **بالتوازي:** Valorant وResident Evil على نفس حساب admin، فالدفعات بالدور (دفعة واحدة لكل admin).

## ما يوجد اليوم (من `ai/.opencode/skills/worlds/video-games/scopes/marvel-rivals/KNOWLEDGE.md`)

`pictureSubject`: realm in-game، «Marvel Rivals». لا قرارات خاصة بـMarvel Rivals في `OWNER_CONTENT_DECISIONS.md`. لا dataset تحت `content-sources/video-games/marvel-rivals/`، ولا سطر لها في `sourced-numbers.ts`.

| العائلة | الحالة | التحدي النشط (بعد `pausedFor`) | الوسيط |
|---|---|---|---|
| place-and-map | active | القنبلة (المرحلة موقوفة) | retrieve |
| visual-recognition | active | القنبلة (المرحلة موقوفة) | retrieve |
| team-up | active | القنبلة (المرحلة موقوفة) | retrieve |
| gameplay-numbers | active (بلا `status`) | مين أقرب | رقمية، **بلا dataset** |
| recognize-sound | **paused** | المرحلة | صوت |
| hero-from-two-clues | **paused** | اقرأ خصمك | صورتان، upload |
| battle-balance | **paused** | مين أقرب | رقمية مرجعية |

التحديات النشطة: **القنبلة** (3 عوائل) و**مين أقرب** (gameplay-numbers). المرحلة: لا عائلة نشطة، والانتقال لأربعة خيارات (D-123/D-124) لم يصل staging بعد، فلا دفعات مرحلة. اقرأ خصمك: لا عائلة نشطة.

## قرار قبل التوليد: gameplay-numbers تُوقف بلا دفعة

لا dataset موثّق ولا سطر في `sourced-numbers.ts`، فدفعة مين أقرب ستأخذ الصحة والتبريد والضرر من ذاكرة الموديل. Marvel Rivals تغيّر هذه القيم كل Season، و`SCOPE.md` يستثني «أرقام التوازن غير المثبتة لنسخة محددة». هذا نفس حكم GoW («ممنوع التوليد من ذاكرة الموديل»)، فلا صرف على دفعة ستُرفض كلها.

## الدفعات

| # | التحدي | العوائل | الدفعة | الحالة |
|---|---|---|---|---|
| A | القنبلة | place-and-map، visual-recognition، team-up | — | ⛔ محجوبة: السكوب غير موجود في DB الـstaging |

## السجل

- 01:09: فتحت السكوب.
- 01:11–01:13: staging API يرجع 502 (Render نائم ويصحى)، ثم رجع.
- 01:13: لا دفعة تشتغل على الحساب. سجل الدفعات: آخرها Overwatch `6b132a63` (awaiting_review).
- 01:20: **عائق قبل أي صرف.** preflight القنبلة يرفض: `HISTORICAL_INVENTORY_INCOMPLETE` — `NOT_CONFIGURED: World or Scope "video-games/marvel-rivals" missing or ambiguous in database catalog` (`deterministic-screen.service.ts` ~L754، `resolveHistoricalTarget`). زر التوليد معطّل («تعذر تحديد الحد الأقصى للتكلفة من الخادم»)، والقائمة تعرض السكوب «⚠️ بلا اسم معروض». نفس حال Valorant. Overwatch اشتغل لأن له مستند Scope قديم (`scope-1785881026837`). الحل: إنشاء مستند Scope لـ`marvel-rivals` في DB الـstaging (Admin → العوالم)، وهذا تعديل بيانات runtime ينتظر موافقة المنسّق/معاذ. لا job أُنشئ، صفر صرف.
- 01:25: gameplay-numbers أُوقفت في الكتالوج (`status: paused` + `pausedReason`)، وأُضيفت لاختبار «unsupported slider angles» في `video-games-family-catalog.spec.ts` وحُذفت من قائمة الأرقام المفتوحة. الـspec: 7/7 ✅.
