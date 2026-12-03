# Scope Knowledge Profile: fifa

## Identity / Boundaries
Defines exactly what belongs in fifa and what crosses into other scopes.

## Experience-Native Knowledge
What fans of fifa know from playing/watching, not from reading wikis.

## Strong Content Territories
Strong: Instantly recognizable gameplay feedback states, distinctive mode-native audiovisual cues, and mechanics whose meaning players learn naturally through play.

## Weak / Boring Territories
Weak: Shallow FUT consumables (Draft Tokens), patch note stat tweaks.

## Evidence Opportunities
Where to find the best IMAGE / AUDIO / TEXT for fifa.

## Terminology / Aliases
Canonical names and acceptable variants for fifa.

## Ambiguity Traps
Common pitfalls (e.g., remakes, reboots, localized names) specific to fifa.

## Scope-Specific Taste
Questions must feel like a satisfying fifa moment.

### Legacy Taxonomy Data:
# FIFA Knowledge

## Identity and Vocabulary

Key sets include titles in the FIFA series (FIFA International Soccer 1993
through FIFA 23, renamed EA Sports FC from 2023), editions, gameplay modes
(Ultimate Team, Career Mode, VOLTA Football, Kick-Off, online modes), cover
athletes, licensed leagues, clubs, stadiums, and the football rules embodied
in the game.

## Stable Classifications

Edition names, the 1993 first-release year, cover athletes per edition,
gameplay-mode names, and core football rules (90-minute standard match, 22
players, offside) are deterministic and can be treated as stable. Live player
ratings, FUT market values, and chemistry are unstable and require dated
sources.

## Recognition Saturation

Ultimate Team, Career Mode, and iconic cover athletes (Kylian Mbappé, Lionel
Messi, Cristiano Ronaldo) are instantly recognized by many players. Use them as
context or comparison rather than relying on bare identification.

## Media Anchors

Cover art, kit and crest designs, stadiums, player-card art, clean UI
elements, and bounded gameplay clips. Avoid menus or audio that state the
intended result.

## Ambiguity and Sources

Ultimate Team content and live-data values (player ratings, prices, chemistry,
live transfers) change frequently and require a version and date label.
Translation and regional cover variants differ; prefer official EA material and
reliable gameplay evidence when needed.

## Machine-Readable Family Catalog

هذه العوائل والزوايا من تصميم عوائل فيديو قيمز المعتمد بتاريخ 2026-12-02. كل عائلة هنا ملك لهذا السكوب؛ المشتركة مكررة في سكوباتها المقصودة. `status: paused` يعني أن زاوية الوسائط معتمدة تصميميًا وتنتظر أصلًا مرخّصًا ومسار عرض صالحًا، ولا تُعرض للمولد حاليًا. عوائل الأرقام غير المعلّقة مؤهلة لمين أقرب بعد تثبيت الجزء/الإصدار والتوثيق. لا توجد عوائل اقرأ خصمك معتمدة في هذا التصميم.

```akwaan-families
{
  "version": 1,
  "scope": "video-games.fifa",
  "families": [
    {
      "familyKey": "card-secrets",
      "name": "أسرار البطاقة",
      "description": "صورة بطاقة بلاي ستايل مخفي؛ تحديد PlayStyle / PlayStyle+؛ بطاقة لاعب؛ كم نجمة Skill Moves؟؛ بطاقة لاعب؛ كم نجمة Weak Foot؟",
      "playerSolve": "صورة بطاقة بلاي ستايل مخفي؛ تحديد PlayStyle / PlayStyle+",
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
      "variants": [
        {
          "key": "playstyle",
          "name": "البلاي ستايل",
          "brief": "صورة بطاقة بلاي ستايل مخفي؛ تحديد PlayStyle / PlayStyle+"
        },
        {
          "key": "skill-moves",
          "name": "نجوم المهارات",
          "brief": "بطاقة لاعب؛ كم نجمة Skill Moves؟"
        },
        {
          "key": "weak-foot",
          "name": "نجوم القدم الضعيفة",
          "brief": "بطاقة لاعب؛ كم نجمة Weak Foot؟"
        }
      ],
      "status": "paused",
      "pausedReason": "تحتاج وسيطًا أصليًا ومسار حقوق ومراجعة للعرض قبل توليدها. اعتماد التصميم لا يوفّر الوسيط.",
      "evidenceType": "image",
      "imageAcquisition": "upload",
      "pausedFor": [
        "bomb"
      ],
      "mechanicAngles": {
        "read-your-opponent": "بلاي ستايل واحد مخفي — الجواب غير محسوم",
        "marhala": "سلّم من بلاي ستايل شائع إلى نادر عبر ثلاث مراحل"
      }
    },
    {
      "familyKey": "masked-player-card",
      "name": "مين اللاعب؟",
      "description": "بطاقة FUT حقيقية مخفية الاسم والوجه، مع الإبقاء على إحصاءات كافية؛ تحديد اللاعب؛ نسخة Gold / Icon / Hero / حدث؛ ضبط ظهور النادي والجنسية لتمييز مستوى الصعوبة",
      "playerSolve": "بطاقة FUT حقيقية مخفية الاسم والوجه، مع الإبقاء على إحصاءات كافية؛ تحديد اللاعب",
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
      "variants": [
        {
          "key": "identity",
          "name": "هوية اللاعب",
          "brief": "بطاقة FUT حقيقية مخفية الاسم والوجه، مع الإبقاء على إحصاءات كافية؛ تحديد اللاعب"
        },
        {
          "key": "card-edition",
          "name": "فئة البطاقة",
          "brief": "نسخة Gold / Icon / Hero / حدث؛ ضبط ظهور النادي والجنسية لتمييز مستوى الصعوبة"
        }
      ],
      "status": "paused",
      "pausedReason": "تحتاج وسيطًا أصليًا ومسار حقوق ومراجعة للعرض قبل توليدها. اعتماد التصميم لا يوفّر الوسيط.",
      "evidenceType": "image",
      "imageAcquisition": "upload",
      "pausedFor": [
        "marhala"
      ],
      "mechanicAngles": {
        "read-your-opponent": "بطاقة مقنّعة — مين اللاعب؟ الجواب يُستنتج من الطاقات، والثقة جزئية",
        "bomb": "بطاقة ظاهرة كاملة — أي دوري؟ شارة تُقرأ بنظرة واحدة"
      }
    },
    {
      "familyKey": "card-ratings",
      "name": "أرقام البطاقة",
      "description": "قيمة PAC أو SHO أو PAS أو DRI أو DEF أو PHY أو التقييم المخبأ",
      "playerSolve": "قيمة PAC أو SHO أو PAS أو DRI أو DEF أو PHY أو التقييم المخبأ",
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
      "status": "paused",
      "pausedReason": "قيمة البطاقة يجب أن تظهر على بطاقة حقيقية مع إخفاء الخاصية المطلوبة؛ لا توجد بعد مجموعة بطاقات موثقة وقالب إخفاء معتمد.",
      "evidenceType": "image",
      "imageAcquisition": "upload",
      "pausedFor": [
        "read-your-opponent"
      ]
    },
    {
      "familyKey": "same-player-two-cards",
      "name": "نسختين للاعب واحد",
      "description": "بطاقتان للاعب نفسه؛ أيهما أعلى في طاقة داخلية معينة؟",
      "playerSolve": "بطاقتان للاعب نفسه؛ أيهما أعلى في طاقة داخلية معينة؟",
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
      "familyKey": "igs-total",
      "name": "مجموع الطاقات الداخلية (IGS)",
      "description": "بطاقة واحدة؛ تقدير مجموع طاقاتها الداخلية؛ بطاقة وسطى مجهولة المجموع وبطاقتان مرجعيتان لهما IGS معلوم الزاوية الثانية تستخدم مقياسًا رقميًا بين مرجعين؛ الأولى نطاق رقمي عادي.",
      "playerSolve": "بطاقة واحدة؛ تقدير مجموع طاقاتها الداخلية",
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
      "variants": [
        {
          "key": "numeric-total",
          "name": "مجموع رقمي",
          "brief": "بطاقة واحدة؛ تقدير مجموع طاقاتها الداخلية",
          "evidenceType": "image",
          "closestSliderMode": "numeric-range",
          "imageAcquisition": "upload"
        },
        {
          "key": "between-cards",
          "name": "بين بطاقتين",
          "brief": "بطاقة وسطى مجهولة المجموع وبطاقتان مرجعيتان لهما IGS معلوم",
          "evidenceType": "image",
          "closestSliderMode": "numeric-references",
          "imageAcquisition": "upload",
          "imagePartCount": 3
        }
      ],
      "status": "paused",
      "pausedReason": "تحتاج بطاقات أصلية مرخّصة وقيم IGS موثقة للبطاقة المستهدفة والمرجعين قبل توليدها.",
      "evidenceType": "image",
      "imageAcquisition": "upload",
      "pausedFor": [
        "read-your-opponent"
      ]
    }
  ]
}
```
