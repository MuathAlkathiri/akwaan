# قصّ الأثر: بيانات الحيوانات

**الملف اللي ينلعب انتقل (2026-12-11، قرار معاذ):**
`backend/src/modules/live-game-sessions/domain/qassa-athar-animals.json` على فرع `feat/qassa-athar-2-server`. هذا الملف الوحيد الذي يقرأه السيرفر. لا توجد نسخة ثانية هنا (النسخة القديمة `animals.json` حُذفت من الفرع ولا تُعدَّل).

**طريقة التعديل:** فرع جديد من `feat/qassa-athar-2-server`، عدّل الملف فقط (يحافظ على الشكل: asOf، columns، weightUnit، lengthUnit، animals، heldBack، missingLength، namesToReview)، شغّل `npm run check:qassa-athar --workspace backend`، ثم PR على نفس الفرع. جلسة الكود ما تعدّل القيم، وما يُدمج شي بدون موافقة معاذ.

**ما بقي هنا:**
- `animals-provenance.json`: مصدر كل قيمة (ADW غالبًا) والتحذيرات. يُحدَّث مع كل تعديل على القيم.
- القيم قُرئت عبر ملخصات WebFetch وليس HTML الخام؛ تنتظر فحصًا يدويًا لعيّنة قبل الدمج.
- قيود الـledger المقترحة في `../LEDGER_PROPOSED_D137_D138.md` و`../LEDGER_PROPOSED_D139.md` (لم تُضف بعد).
