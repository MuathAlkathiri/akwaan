# بريف كودكس: استيراد بطاقات FC

**2026-12-03**

اقرأ `DATA_CONTRACT.md` بجانب هذا الملف أولًا — هو يقول **ماذا**، وهذا يقول
**كيف**. وإحداثيات التركيب في `fc_layout_spec.json`: **لا تلمسه**.

## المطلوب

1. **جالب السجلات** — FC26 و FC27، ذهبية نادرة + أيقونة فقط.
2. **كاش الطبقات** — مرة واحدة.
3. **المراجعة** — عيّنة من مسار ثانٍ.

---

## الفخاخ — قبل أن تكتب سطرًا

### 1. صفحات futwiz تُبنى في المتصفح
`fetch()` على HTML الصفحة يرجّع صفحة **بلا بطاقات**؛ التطبيق Next.js يرسمها
بعد التحميل. جُرّب: `fetch` رجّع مصفوفات فاضية، ونفس الصفحة في متصفح حقيقي
رجّعت كل شي.

فإما تجد مسار البيانات (`_next/data` أو نقطة JSON) أو تستعمل متصفحًا بلا
واجهة. **لا تستنتج أن البطاقة غير موجودة لأن `fetch` رجّع فاضي.**

### 2. اسم ملف الإطار يختلف بين الإصدارين
الجدول في العقد. `fc26/items/1_3.png` غير موجود. `frameFile` **مقروء** لا
محسوب — وإلا 404 صامت وبطاقة بلا إطار.

### 3. `ingestRemote` مقفولة خلف راية
`EngineImageIngestionService.ingestRemote` أول ما تفعله:

```ts
if (!resolveEngineMediaFlags(this.config).enrichment) {
  return { status: 'failed', failureReason: 'MEDIA_ENRICHMENT_DISABLED', … };
}
```

**ترجّع `failed` ولا ترمي.** فالمهمة تكمل «بنجاح» وقد جلبت صفر طبقة. افحص
الراية في أول المهمة وأوقفها برسالة واضحة.

### 4. لا تستعمل روابط `cdn-cgi/image`
الموقع يعرض الصور عبر معيد تحجيم Cloudflare يعيد الترميز إلى webp ويغيّر
الأبعاد. **استعمل المسار الخام** `cdn.futwiz.com/assets/img/…` — الإحداثيات
مقيسة عليه.

### 5. الحرّاس يُستبعدون قبل فحص الطاقات
طاقات الحارس الست مختلفة. `position === 'GK'` → استبعاد، قبل أي فحص آخر.

### 6. لا تستنتج الندرة من رقم الوجه
أرقام وجوه الأيقونات قصيرة (زيدان `1397`) والحاليين طويلة (مبابي
`151226691`). الفرق حقيقي لكنه عرض جانبي لتاريخ ترقيم EA، لا قاعدة.
**الندرة من الإطار.**

### 7. التخزين بالمحتوى موجود — لا تكتب كاشًا بالرابط
`LocalImageStorageService.saveContentAddressed` ترجّع `sha256` و`objectKey`
و**`reusedLocalFile`**. عدم التكرار جاهز ومبني على المحتوى. كاش مفتاحه الرابط
يجلب نفس البايتات مرتين ولا يكشف تطابق ملفين مختلفي الرابط.

### 8. الحقل الناقص يحجب السجل كاملًا
لا `0` ولا `null` ولا `[]`.

---

## الخطوات

### 1. المخطط
`backend/src/modules/world-content/schemas/fc-card.schema.ts`
فهرس فريد على `cardId`، وفهرس على `(edition, rarity)`.

### 2. السياسة
`backend/src/modules/content-engine/domain/fc-card.policy.ts` + spec

على نمط `marhala-content.policy.ts`: ثوابت مفردات مصدَّرة، حرّاس نوع، رموز
أخطاء مصدَّرة. **نقية بلا شبكة ولا قاعدة بيانات** فتُختبَر بلا تجهيزات.

رموز: `FC_CARD_FIELD_MISSING` · `FC_CARD_RATING_OUT_OF_RANGE` ·
`FC_CARD_STATS_SHAPE_INVALID` · `FC_CARD_POSITION_INVALID` ·
`FC_CARD_GOALKEEPER_OUT_OF_SCOPE` · `FC_CARD_PLAYSTYLES_BEFORE_FC24` ·
`FC_CARD_FRAME_UNRESOLVED`

### 3. القارئ
`backend/src/modules/content-engine/infrastructure/futwiz-card.reader.ts` + spec

على نمط `wikidata.discovery.ts`: `fetchImpl` قابل للحقن (انظر
`DiscoveryHttpOptions` في `discovery-http.ts`) فتُختبَر بلا شبكة. مهلة صريحة.
يرجّع سجلات **خامة**؛ التحقق في السياسة لا هنا.

### 4. الطبقات
`backend/src/modules/content-engine/application/fc-card-layers.service.ts` + spec

تستدعي `EngineImageIngestionService.ingestRemote`. دليل خاص:

```ts
export const FC_CARD_LAYER_DIRECTORY = ['world-content', 'fc-cards'];
```

طبقة فاشلة تحجب السجل، مع تسجيل السبب.

### 5. المهمة
`backend/src/scripts/import-fc-cards.ts` + spec

على نمط `import-reviewed-questions.ts`. `--edition` و`--limit` و`--dry-run`،
والافتراضي `--dry-run`. **لا كتابة في قاعدة الإنتاج.**

### 6. المراجعة
`backend/src/scripts/audit-fc-cards.ts` + spec

20 سجلًا من **صفحة اللاعب**. أي عدم تطابق: **اخرج برمز غير صفري واطبع
الفرق.** لا ترقيع ولا إعادة محاولة ولا تحديث للمخزّن.

---

## الاختبارات

| الحالة | المتوقع |
|---|---|
| ذهبية FC26 كاملة | تُقبل، `frameFile` = `fc26/items/gold-rare.png` |
| ذهبية FC27 كاملة | تُقبل، `frameFile` = `fc27/items/1_3.png` |
| أيقونة في الإصدارين | تُقبل، `frameFile` = `.../items/12.png` |
| مركز `GK` | `FC_CARD_GOALKEEPER_OUT_OF_SCOPE` — قبل فحص الطاقات |
| خمس طاقات لا ست | `FC_CARD_STATS_SHAPE_INVALID` |
| `rating` = 0 أو 100 | `FC_CARD_RATING_OUT_OF_RANGE` |
| `weakFoot` = 0 أو 6 | خطأ |
| `playStyles` فاضية | يُحجب — لا تُقبل كقائمة فارغة |
| بلاي ستايل في FC23 | `FC_CARD_PLAYSTYLES_BEFORE_FC24` |
| إطار يرجّع 404 | `FC_CARD_FRAME_UNRESOLVED`، السجل يُحجب |
| طبقة وجه مفقودة | السجل يُحجب مع سبب مسجّل |
| الراية مطفأة | المهمة تتوقف برسالة، لا تكمل بصفر طبقة |
| إعادة تشغيل بلا تغيير | صفر كتابة، `reusedLocalFile` صحيح |
| قيمة تغيّرت عن المخزّن | تُرفع، لا تُكتب فوق |
| عدم تطابق في المراجعة | خروج غير صفري + طبع الفرق |

---

## قبل التسليم

- `npx jest --maxWorkers=2` في `backend/` — الكل أخضر. الخط الحالي:
  **305 مجموعة · 6422 اختبارًا**.
- فحص الأنواع نظيف.
- ESLint نظيف **على ملفاتك**. الفحص الشامل يفشل بأخطاء سابقة في ملفات أخرى —
  لا تصلحها هنا.
- `--dry-run` على دفعة حقيقية + تقرير المراجعة.

**لا تكوّم ولا تدفع.** المالك يكوّم ويدفع.

---

## ما لا يُطلب

- **لا أسئلة.** المحرك يبنيها.
- **لا مركّب بطاقات.** مهمة أخرى؛ أنت تجهّز مدخلاتها.
- **لا تلمس `fc_layout_spec.json`.**
- **لا تعديل صور.**
- **لا بطاقات أحداث** (D-112)، **ولا قبل FC24** (D-111)، **ولا حرّاس**.
- **لا تخمّن قيمة.** غير الموثّق يُحجب.
