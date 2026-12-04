# Scope Knowledge Profile: marvel-rivals

## Identity / Boundaries
تُستخدم حدود السكوب المحددة في `SCOPE.md`.

## Source and Version Discipline
الأسئلة من اللعبة المنشورة فقط؛ تُثبّت النسخة أو التحديث عند تغير الحقيقة، وتُراجع الوسائط وحقوقها قبل التوليد.


## Machine-Readable Family Catalog

هذه العوائل والزوايا من تصميم عوائل فيديو قيمز المعتمد بتاريخ 2026-12-02. كل عائلة هنا ملك لهذا السكوب؛ المشتركة مكررة في سكوباتها المقصودة. `status: paused` يعني أن زاوية الوسائط معتمدة تصميميًا وتنتظر أصلًا مرخّصًا ومسار عرض صالحًا، ولا تُعرض للمولد حاليًا. عوائل الأرقام غير المعلّقة مؤهلة لمين أقرب بعد تثبيت الجزء/الإصدار والتوثيق. لا توجد عوائل اقرأ خصمك معتمدة في هذا التصميم.

```akwaan-families
{
  "version": 1,
  "scope": "video-games.marvel-rivals",
  "pictureSubject": {
    "realm": "in-game",
    "title": "Marvel Rivals",
    "titleAr": "مارفل رايفلز"
  },
  "families": [
    {
      "familyKey": "place-and-map",
      "name": "اعرف المكان والخريطة",
      "description": "صورة موقع داخل خريطة؛ تحديد الخريطة أو الموقع المعروف",
      "playerSolve": "صورة موقع داخل خريطة؛ تحديد الخريطة أو الموقع المعروف",
      "modality": "image",
      "mechanicFit": {
        "marhala": "EXCELLENT",
        "read-your-opponent": "LIMITED",
        "bomb": "EXCELLENT",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "match"
      ],
      "status": "active",
      "evidenceType": "image",
      "imageAcquisition": "retrieve",
      "pausedFor": [
        "marhala",
        "read-your-opponent"
      ]
    },
    {
      "familyKey": "recognize-sound",
      "name": "اعرف الصوت",
      "description": "صوت بطل أو ألتمت مميز؛ يُتعرّف عليه من أول ثانية أو ثانيتين",
      "playerSolve": "صوت بطل أو ألتمت مميز؛ يُتعرّف عليه من أول ثانية أو ثانيتين",
      "modality": "audio",
      "mechanicFit": {
        "marhala": "EXCELLENT",
        "read-your-opponent": "GOOD",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "match"
      ],
      "status": "paused",
      "pausedReason": "تحتاج وسيطًا أصليًا ومسار حقوق ومراجعة للعرض قبل توليدها. اعتماد التصميم لا يوفّر الوسيط. القنبلة الحالية تمنع الصوت؛ زوايا الصوت للمرحلة فقط.",
      "pausedFor": [
        "read-your-opponent"
      ],
      "evidenceType": "audio"
    },
    {
      "familyKey": "visual-recognition",
      "name": "التعرف البصري على الشخصية والقدرة والعنصر",
      "description": "أيقونة قدرة، سلاح، صورة بطل أو لقطة تنفيذ ألتمت؛ تحديد الاسم",
      "playerSolve": "أيقونة قدرة، سلاح، صورة بطل أو لقطة تنفيذ ألتمت؛ تحديد الاسم",
      "modality": "image",
      "mechanicFit": {
        "marhala": "EXCELLENT",
        "read-your-opponent": "LIMITED",
        "bomb": "EXCELLENT",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "match"
      ],
      "status": "active",
      "evidenceType": "image",
      "imageAcquisition": "retrieve",
      "pausedFor": [
        "marhala",
        "read-your-opponent"
      ]
    },
    {
      "familyKey": "gameplay-numbers",
      "name": "أرقام اللعب وخصائصه",
      "description": "مدى وقدرة ومدة تبريد وضرر وصحة بقيم مثبتة للنسخة",
      "playerSolve": "مدى وقدرة ومدة تبريد وضرر وصحة بقيم مثبتة للنسخة",
      "modality": "numeric",
      "mechanicFit": {
        "marhala": "DO_NOT_FORCE",
        "read-your-opponent": "GOOD",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "closestSliderMode": "numeric-range",
      "status": "paused",
      "pausedReason": "إقفال السكوب 2026-12-05: لا dataset موثّق تحت content-sources/video-games/marvel-rivals/ ولا سطر في sourced-numbers.ts، فالصحة والتبريد والضرر ستأتي من ذاكرة الموديل، وMarvel Rivals تغيّرها كل Season. تعود بعد dataset موثّق مثبّت على Season محدد (مصدران لكل قيمة) وسطر في sourced-numbers.ts.",
      "variants": [
        {
          "key": "hero-health",
          "name": "صحة البطل",
          "brief": "قدّر صحة بطل محدد في إصدار مثبت؛ اذكر حالة البطل وأي مكافآت أو استثناءات مؤثرة."
        },
        {
          "key": "ability-timing",
          "name": "زمن القدرة",
          "brief": "قدّر مدة أو تبريد قدرة محددة لبطل محدد في إصدار مثبت، بالثواني."
        },
        {
          "key": "ability-range-or-damage",
          "name": "مدى أو ضرر القدرة",
          "brief": "قدّر مدى أو ضرر قدرة واحدة في إصدار مثبت؛ عرّف الهدف والوحدة والحالة التي تنطبق عليها القيمة."
        }
      ],
      "pausedFor": [
        "read-your-opponent"
      ]
    },
    {
      "familyKey": "team-up",
      "name": "Team-Up",
      "description": "تحديد البطل أو الشريك من أيقونة/صورة قدرة Team-Up مميزة",
      "playerSolve": "تحديد البطل أو الشريك من أيقونة/صورة قدرة Team-Up مميزة",
      "modality": "image",
      "mechanicFit": {
        "marhala": "EXCELLENT",
        "read-your-opponent": "LIMITED",
        "bomb": "EXCELLENT",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "match"
      ],
      "status": "paused",
      "pausedReason": "دفعة staging 6b133d53 (2026-12-05): خانات team-up الثماني رجعت كلها صورة بطل عادية وسؤال «من هذه الشخصية؟» (Groot، Rocket، Magneto، Storm، Star-Lord، Black Widow، Thor، Loki)، بلا أيقونة أو لقطة قدرة Team-Up ولا شريك. يعني نسخة من visual-recognition. تعود بعد قائمة موثّقة بأزواج Team-Up الحقيقية لكل Season مع أيقوناتها (Data).",
      "evidenceType": "image",
      "imageAcquisition": "retrieve",
      "pausedFor": [
        "marhala",
        "read-your-opponent"
      ]
    },
    {
      "familyKey": "hero-from-two-clues",
      "name": "البطل من دليلين",
      "description": "صورتا قدرتين أو سلاح وقدرة لبطل واحد؛ تحديد البطل دون ذكر اسمه",
      "playerSolve": "صورتا قدرتين أو سلاح وقدرة لبطل واحد؛ تحديد البطل دون ذكر اسمه",
      "modality": "image",
      "mechanicFit": {
        "marhala": "EXCELLENT",
        "read-your-opponent": "EXCELLENT",
        "bomb": "EXCELLENT",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "match"
      ],
      "status": "paused",
      "pausedReason": "تحتاج وسيطًا أصليًا ومسار حقوق ومراجعة للعرض قبل توليدها. اعتماد التصميم لا يوفّر الوسيط. تحتاج هذه الزاوية تركيب صورة واحدة قبل دعمها في القنبلة.",
      "evidenceType": "image",
      "imageAcquisition": "upload",
      "imagePartCount": 2,
      "pausedFor": [
        "marhala",
        "bomb"
      ]
    },
    {
      "familyKey": "battle-balance",
      "name": "ميزان المعركة",
      "description": "تقدير قيمة قدرة أو بطل بين قيمتين مرجعيتين من اللعبة نفسها؛ صحة/ضرر/مدى/تبريد تعرض في مين أقرب كموضع بين مرجعين من الإصدار نفسه، بمقياس رقمي بين مرجعين.",
      "playerSolve": "تقدير قيمة قدرة أو بطل بين قيمتين مرجعيتين من اللعبة نفسها؛ صحة/ضرر/مدى/تبريد",
      "modality": "numeric-comparison",
      "closestSliderMode": "numeric-references",
      "mechanicFit": {
        "marhala": "DO_NOT_FORCE",
        "read-your-opponent": "GOOD",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "status": "paused",
      "pausedReason": "تحتاج حقائق مرجعية موثقة لقيم الحدين والهدف ضمن الإصدار نفسه قبل توليدها ومراجعتها.",
      "pausedFor": [
        "read-your-opponent"
      ]
    }
  ]
}
```
