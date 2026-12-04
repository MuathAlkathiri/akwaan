# STATUS — video-games / minecraft

- **الفرع:** `scope/video-games-minecraft` (worktree `~/akwaan-minecraft`، من `origin/staging` b1c305dc).
- **DAY-PLAN:** الخطوة 2 (إقفال سكوب). البداية **20:22** (+03، 2026-12-04). النهاية: —
- **المرحلة الحالية:** بانتظار دفعات معاذ (القنبلة، المرحلة، اقرأ خصمك). Data يبني dataset الأرقام بالتوازي.

## العوائل (من `KNOWLEDGE.md` على staging)

| العائلة | النوع | الحالة | التحدي المفتوح | الخطة |
|---|---|---|---|---|
| place-and-map | صورة · retrieve | active | القنبلة | دفعة القنبلة |
| visual-recognition | صورة · retrieve | active | القنبلة | دفعة القنبلة |
| crafting-grid | صورة · retrieve | active | المرحلة | دفعة المرحلة (خطر: صورة الشبكة قد تُظهر الناتج = تسريب) |
| transformation-lab | صورة · retrieve | active | المرحلة | دفعة المرحلة |
| mob-drops | صورة · retrieve | active | المرحلة | دفعة المرحلة |
| deceptive-block | صورة · retrieve | active | اقرأ خصمك | دفعة اقرأ خصمك |
| gameplay-numbers | رقم | active (بلا status) | مين أقرب | **لا يولَّد** قبل dataset موثّق + صف في `sourced-numbers.ts` |
| enchantment-effects | رقم | active (بلا status) | مين أقرب | نفس السابق |
| world-interactions | صورة من جزأين · upload | paused | — | **مؤجلة:** لوحة من صورتين (imagePartCount 2)، لم تُفتح في الخطوة 1 |
| recognize-sound | صوت | paused | — | **مؤجلة:** لا مسار صوت |
| resource-anchors | رقم بين مرجعين | paused | — | **مؤجلة:** تحتاج حقائق مرجعية موثّقة (pausedReason) |

## السجل

| الوقت | الخطوة | الحالة | ملاحظة |
|---|---|---|---|
| 20:22 | Intake | ✅ | worktree + STATUS. لا PR مفتوح لماينكرافت. لا dataset في `content-sources/video-games/minecraft/`. |
| 20:30 | Data (أرقام) | ✅ | `gameplay-numbers.json`: 105 سجلًا، 104 verified (minecraft.wiki + Fandom، **استقلالهما جزئي**). health 46 · enchant max level 30 · duration 15 · distance/height/count 13. انظر `DATA.md`. |
| 20:45 | Engine (أرقام) | 🚧 | صفّا Minecraft في `sourced-numbers.ts` (gameplay-numbers + enchantment-effects)؛ enchantment-effects يصير variant واحدًا `max-level` (البيانات لا تدعم حساب الضرر). محلي، لم يُدفع. |
| 20:50 | دفعة القنبلة `6b12f7ca…` | 🚧 | قيد التشغيل (مرحلة الصور). دفعتا المرحلة واقرأ خصمك لا تظهران في سجل الدفعات. |

## يحتاج معاذ

1. توليد 3 دفعات × 20 على staging: `video-games/minecraft` → القنبلة، المرحلة، اقرأ خصمك. **لا تولّد مين أقرب** لماينكرافت الآن (أرقام من ذاكرة الموديل).

## يحتاج المحرك

(لا شيء بعد.)
