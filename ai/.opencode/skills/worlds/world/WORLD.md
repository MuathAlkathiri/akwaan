# World: عالم الدول (World)

Approved by the owner, 2026-12-22: the name «عالم الدول» (was «العالم»), eight
regional Scopes, and the Signature «رسالة من المسافر». Design:
`docs/superpowers/specs/2026-12-22-travel-call-design.md`; roadmap §16.12. On
2026-12-24 the owner made a whole country an answer, amended in
`docs/superpowers/specs/2026-12-24-travel-call-countries-design.md`. The
four older Scopes (countries-flags, cities-landmarks, geography,
peoples-cultures) are replaced and must not come back beside these.

- `worldId`: `world`
- Status: not open to players.

## World Identity
الدول والأماكن مثل ما يعرفها الناس: من سفرة عائلة، أو فيلم، أو مباراة، أو مقطع.
مو درس جغرافيا. اللي ضعيف في الجغرافيا يقدر يكون أحسن لاعب لأنه يوصف زين.

## Player Experience
لحظة «أعرف وين هذا!»، ونقاش على الخريطة: «لا لا، يمين شوي». والضحك على رسائل
المسافر لما تنكشف.

## Scopes
Each country is in exactly one. The server's list is
`TRAVEL_CALL_COUNTRIES` in `backend/src/modules/world-content/domain/travel-call-maps.ts`.

| Scope | Name |
|---|---|
| `arab-countries` | الدول العربية |
| `western-europe` | غرب أوروبا |
| `eastern-europe` | شرق أوروبا |
| `east-asia` | شرق آسيا |
| `central-south-asia` | وسط وجنوب آسيا |
| `africa` | أفريقيا |
| `north-america` | أمريكا الشمالية |
| `south-america` | أمريكا الجنوبية |

Oceania is in no Scope yet.

## World vs Scope Responsibility
The World sets tone, borders and safety. A Scope sets its countries, its map and
its places list.

## Strong Content Territories
- دولة كاملة تعرفها العائلة، وفيها معلم له شكل ينوصف.
- معلم واحد بدل الدولة، إذا الدولة مشهورة جداً. مين تُسأل بمعلم: ملف «رسالة من المسافر».
- وجهات السفر المشهورة عند السعوديين، حتى لو صغيرة (بونشاك، زيلامسي).
- أماكن الأفلام والكورة والأنمي.

## Weak / Meta Territories
- عواصم وأعلام ومساحات تنحفظ من الكتاب.
- أرقام سكان، وترتيب اقتصادي، وتواريخ تأسيس.
- مكان يعرفه محب الجغرافيا بس.

## Natural Evidence Forms
- صورة حقيقية مرخّصة للمكان، بدون كتابة تقول اسمه. لا صور مولّدة.
- خريطتنا نحن، بدون أي أسماء.

## Rules for every item
1. **Nothing mentions Israel**: no question, option, clue, answer, place, flag or
   map label (owner, 2026-12-22). `banned-mentions.policy.ts` refuses the text;
   pictures and maps are for the reviewer to catch.
2. **Borders follow the Saudi survey authority (GEOSA)**, spec §10: Palestine
   whole, one Somalia, one Cyprus, Morocco with no line. No place is taken from
   land whose owner is disputed, and a pin on it is inside both its countries.
3. **A position is never the model's.** It comes from the places list, read from
   Wikidata or the place's official site and checked against a second source. A
   country's borders come from the script that draws the maps.
4. Facts in clues carry a source. No live or political facts.
5. No mockery of a people, a faith or a country; no stereotype as a clue.
6. Saudi dialect, gender-neutral.

## World-Specific Anti-Patterns
- سؤال كتاب مدرسي بغلاف سفر.
- تلميح ما يعرفه إلا اللي زار المكان.
- دولة ما تنكتب لها ثلاث تلميحات عادلة.

## Signature
`travel-call` (رسالة من المسافر), exclusive to this World:
`ai/.opencode/skills/challenge-types/travel-call/SKILL.md`.

## Board
Four slots (roadmap §3.1): the Signature plus `read-your-opponent`, `closest` and
`bomb`. The other three have no design for this World yet; the World does not open
before they do. Owner's note, 2026-12-22: currency questions go to القنبلة, not
اقرأ خصمك.

This World supplies presentation context only.
