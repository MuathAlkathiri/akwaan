# Scope Knowledge Profile: east-asia

## Identity / Boundaries
«شرق آسيا». وجهات السفر المعروفة (بالي، بونشاك، كوالالمبور، بوكيت، جيجو) وأماكن الأنمي والأفلام (فوجي، جبال أفاتار).
See SCOPE.md for the countries.

## Strong Content Territories
- مكان واحد محدد تعرفه عائلة سعودية من السفر أو الأفلام أو الكورة أو المقاطع.
- صورة فيها أشياء تنوصف: شكل غريب، ألوان، ناس يسوون شي، أكل، جو.

## Weak / Boring Territories
- مكان ما يعرفه إلا محب جغرافيا.
- دولة كاملة أو منطقة واسعة: الدبوس يحتاج نقطة.
- صورة عامة (شارع، غابة، شاطئ) ما تفرق عن غيرها.

## Ambiguity Traps
- A long thing is not one spot: the Great Wall runs for thousands of kilometres, so it is not a place here.
- Taiwan, Hong Kong and Macau are drawn, but no place is taken from them: naming their country is a dispute we do not need.
- Tokyo and Kyoto are both inside Mount Fuji's 3-point ring: the list keeps one of the three.
- Two places closer than 300 km are one pin; the checker refuses the pair.

## Families
One family, drawn from the Scope's places list. The World's other three challenges have none yet.

| Family | Name | رسالة من المسافر | اقرأ خصمك | مين أقرب | القنبلة | Answer modes | Status |
|---|---|---|---|---|---|---|---|
| `traveller-place` | مكان المسافر | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | travel_call | active |

## Machine-Readable Family Catalog

```akwaan-families
{
  "version": 1,
  "scope": "world.east-asia",
  "families": [
    {
      "familyKey": "traveller-place",
      "name": "مكان المسافر",
      "description": "مكان واحد من قائمة السكوب (content-sources/world/east-asia/places.json). المحرك يختار المكان، والموديل يكتب ثلاث تلميحات من مقالة المكان والكلمات الممنوعة، ولا يختار مكان ولا نقطة. الصورة حقيقية ورخصتها مكتوبة. الزوايا: مكان تعرفه العائلة من السفر أو الأفلام أو المقاطع.",
      "playerSolve": "واحد يشوف الصورة ويوصفها بدون الكلمات الممنوعة، والفريق يحط الدبوس على الخريطة.",
      "modality": "image",
      "evidenceType": "image",
      "scalability": "MEDIUM",
      "mechanicFit": {
        "travel-call": "EXCELLENT",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "travel_call"
      ],
      "status": "active",
      "capacity": 17
    }
  ]
}
```
