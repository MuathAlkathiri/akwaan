/**
 * The owner's taste, a note a World and one for every World. The Admin page
 * «ذوقي» edits them (`engine_taste_notes`); these first ones are used until a
 * World's note is saved there.
 */
export const EVERY_WORLD = 'all';
export const MAX_TASTE_NOTE_LENGTH = 1200;
export const KEPT_TASTE_NOTE_VERSIONS = 5;

export const FIRST_TASTE_NOTES: Readonly<Record<string, string>> = {
  [EVERY_WORLD]:
    'سؤال مباشر بجملة وحدة، من 4 إلى 7 كلمات و9 بالكثير. بدون قصة ولا سيناريو ولا تعليق ولا علامة تعجب. السؤال أو الجواب لازم يكون من العالم نفسه: إذا شلنا العالم وبقى السؤال له معنى، فهو تلبيس ومرفوض. المتعة في الشي اللي نختاره وفي الخيارات الغلط.',
  food: 'بسيط ويناسب العايلة، وفيه لحظة تذكّر أو مفاجأة. اسأل عن الأكل مثل ما ناكله ونطلبه ونشوفه. لا «من أي بلد؟»، ولا نبات أو كيمياء أو إحصائيات.',
  world:
    'ثقافة ولهجات وأماكن ولحظات صارت في الدولة نفسها. لا تقدير بحت مثل الأسعار والمسافات ودرجات الحرارة. القنبلة علم وعملة بس. تقليد الصوت بشر يتكلمون بلهجتهم.',
  'video-games':
    'ثلث من تجربة اللعب، وثلث تذكّر، وثلث للي متعمق في اللعبة.',
  music:
    'الأغاني المعروفة في السعودية والترند، واسمها سهل. لا «من أي كرتون؟». أسماء المغنيين الأجانب بالإنجليزي.',
  football: 'أهداف ونهائيات وكرات ذهبية ونجوم. لا قصص غريبة ولا ألقاب أندية.',
  movies:
    'أسماء الأفلام الأجنبية وشخصياتها بالإنجليزي. مشاهد وجمل يعرفها الكل.',
  puzzles:
    'سهلة الفهم من أول نظرة، وتناسب الكبار. لا رسومات تشبه ألعاب الأطفال.',
  animals: 'أسئلة خفيفة وسريعة. لا أرقام جافة ولا معلومات طويلة.',
};

/** The prompt section: every World's note first, then the World's own. */
export function formatTasteNotes(
  notes: readonly string[] | undefined,
): string | undefined {
  const lines = (notes ?? []).map((note) => note.trim()).filter(Boolean);
  if (!lines.length) return undefined;
  return [
    '## ذوق صاحب اللعبة (SUBORDINATE TO CANONICAL RULES)',
    'What the owner of the game enjoys, in their own words. It guides taste only: it never changes the mechanic, World, Scope, slot or schema rules, and when it conflicts with one of them, obey the rule.',
    `<owner_taste>\n${lines.join('\n')}\n</owner_taste>`,
  ].join('\n');
}
