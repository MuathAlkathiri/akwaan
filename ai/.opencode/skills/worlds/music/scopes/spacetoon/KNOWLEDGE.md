# Scope Knowledge Profile: spacetoon

## Identity / Boundaries
«سبيستون»: the Arabic theme songs of the cartoons a Saudi/Gulf table grew up
with on Spacetoon. See SCOPE.md for the boundary. Angles designed in
`docs/content/scopes/music/spacetoon/ANGLES.md` and approved at Gate 1 (owner,
2026-12-11): ship «الشارة من أول نغمة» first, the text angles («من أي شارة؟»,
«كمّل الشارة», «بصوت مين؟», «الشارة الدخيلة», «كم عمر الكرتون؟») after. The
Bomb frame of the Arabic opening is Music but deferred.

## Strong Content Territories
The first two seconds of a theme, the line everyone sings back, which voice
sang which theme (where verified), and the cartoon behind a theme.

## Weak / Boring Territories
Dubbing studios, composers and lyricists, Arabic air dates, episode counts,
remakes and covers, anything about the show's plot (Anime World).

# Spacetoon Knowledge

## Safe Entity Sets

- The theme list is the engine's (`backend/src/modules/content-engine/domain/
  first-note-themes.data.ts`): each theme with its cartoon's Arabic name, fan
  forms, original title, fame, genre clue and, only where two sources credit
  the voice, its performer.
- Voices of the era: رشا رزق, طارق العربي طرقان, سونيا بيطار, هالة الصباغ —
  each named only on themes whose vocal credit is verified.

## Ambiguity and Sources

- طارق العربي طرقان composed many themes others sang: a composer credit is
  not a vocal credit. A performer needs two sources for the voice.
- A show with several Arabic themes (أبطال الديجيتال parts, الكابتن ماجد parts)
  pins one version; the accepted answer is the cartoon's name whatever the part.
- The store holds re-recordings (album «شارات», 2015–2022, with guest
  singers), covers and piano versions, not the TV masters. من أول نغمة never
  uses the store here: the reviewer picks the original on YouTube.
- Many themes sing the cartoon's name early. The clip must not sing any
  accepted answer (`avoidSungTitles`); a theme with no such window is held.

---

## Machine-Readable Family Catalog

الكتلة أدناه هي عوائل سكوب **سبيستون (`music.spacetoon`)** كما اعتمدها المالك في البوابة 1 (2026-12-11). أول عائلة «الشارة من أول نغمة»، والعوائل النصية تنضاف بعدها. من أول نغمة هنا من قائمة الشارات المثبّتة (`first-note-themes.data.ts`): النموذج يختار الشارة ونوع التلميح بس، والمحرك يكتب السؤال «وش الكرتون؟» والإجابات والتلميح. التسجيل يختاره المراجع من يوتيوب (الشارة الأصلية فقط)، وحقوقه استرشادية وليست مُخلاة (D-012).

```akwaan-families
{
  "version": 1,
  "scope": "music.spacetoon",
  "audioSource": "song-preview",
  "families": [
    {
      "familyKey": "song-opening",
      "name": "الشارة من أول نغمة",
      "description": "شارة كرتون من قائمة السكوب المثبّتة، والجواب اسم الكرتون (مو اسم الأغنية). السؤال «وش الكرتون؟». المحرك يعطي القائمة والنموذج يختار منها بس. المقطع (أقصاه 15 ثانية) من الشارة العربية الأصلية كما انعرضت، يختارها المراجع من يوتيوب: لا «الجديدة» ولا كوفر ولا بيانو ولا ميدلي. المقطع ما يكون فيه اسم الكرتون مغنّى؛ شارة ما لها نافذة كذا ما تطلع (SONG_TITLE_IN_CLIP). قبل المزاد تلميح واحد: صوت الشارة إذا موثّق من مصدرين، وإلا نوع الكرتون («كرتون رياضة»). ما فيه سنة ولا حد سنة.",
      "playerSolve": "اسمع أقل عدد ثواني تعرف منها الشارة، وزايد على قد ثقتك.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "LOW",
      "mechanicFit": {
        "first-note": "EXCELLENT",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "match"
      ],
      "status": "active",
      "variants": [
        {
          "key": "icon-genre",
          "name": "أيقونة + نوع الكرتون",
          "brief": "ICON: شارة يغنيها كل اللي تربّى على سبيستون. التلميح نوع الكرتون (other)."
        },
        {
          "key": "icon-artist",
          "name": "أيقونة + الصوت",
          "brief": "ICON: شارة يغنيها كل اللي تربّى على سبيستون. التلميح صوت الشارة (artist) إذا القائمة تسمح، وإلا نوع الكرتون."
        },
        {
          "key": "known-genre",
          "name": "معروفة + نوع الكرتون",
          "brief": "KNOWN: شارة يعرفها متابع سبيستون. التلميح نوع الكرتون (other)."
        }
      ],
      "capacity": 27
    }
  ]
}
```
