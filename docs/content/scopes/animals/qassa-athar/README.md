# قصّ الأثر: بيانات الحيوانات (2026-12-11)

- `animals.json`: القائمة النهائية، 72 حيوان في 6 سكوبات (savanna, jungle, marine, birds, desert, venomous).
  الأعمدة: class, diet, habitat (categorical)، weightKg (kg)، legs (عدد)، lengthCm (سم) (numeric).
  `aliasesAr`: أسماء بديلة مقبولة كإجابة. `heldBack` و`missingLength` خارج اللعب. `namesToReview`: أسماء بانتظار مراجعة المالك.
- `animals-provenance.json`: مصدر كل قيمة (ADW غالبًا) والتحذيرات.
- القيم قُرئت عبر ملخصات WebFetch وليس HTML الخام؛ تنتظر فحصًا يدويًا لعيّنة قبل الاعتماد.
- القرارات المقترحة في `../LEDGER_PROPOSED_D137_D138.md` و`../LEDGER_PROPOSED_D139.md` (لم تُضف للـledger بعد).
