/**
 * Invented texts, one per length tier, for the Bomb text card (D-140): a
 * lyric line with its missing word, and a game question. Not real lyrics.
 */
export const TEXT_CARD_SAMPLES: ReadonlyArray<{
  name: string;
  kind: 'lyric' | 'question';
  size: number;
  text: string;
}> = [
  {
    name: 't1-lyric',
    kind: 'lyric',
    size: 64,
    text: 'أنا وأخي ____ في الطريق',
  },
  {
    name: 't2-lyric',
    kind: 'lyric',
    size: 52,
    text: 'نمشي معًا تحت المطر ونغني ____ حتى يعود الصبح من جديد',
  },
  {
    name: 't3-lyric',
    kind: 'lyric',
    size: 42,
    text: 'في كل صباح نفتح الشباك ونسمع صوت العصافير، ونركض في الحارة مع ____ ونحلم بيوم كبير جدًا',
  },
  {
    name: 't4-lyric',
    kind: 'lyric',
    size: 34,
    text: 'كنا صغارًا نجلس قرب الشاشة كل عصر، ننتظر الشارة ونردد الكلمات بصوت عالٍ، ونعرف أن ____ سيعود غدًا بمغامرة جديدة ما نعرف نهايتها',
  },
  {
    name: 't1-question',
    kind: 'question',
    size: 64,
    text: 'وش اسم سلاح كريتوس الأول؟',
  },
  {
    name: 't2-question',
    kind: 'question',
    size: 52,
    text: 'في أي مرحلة من اللعبة يحصل كريتوس على الفأس اللي يرجع ليده؟',
  },
  {
    name: 't3-question',
    kind: 'question',
    size: 42,
    text: 'وش اسم المنطقة اللي يبدأ فيها اللاعب أول مرة في القصة، قبل ما يطلع من الغابة ويشوف الجبل لأول مرة؟',
  },
  {
    name: 't4-question',
    kind: 'question',
    size: 34,
    text: 'في المهمة اللي يطلب فيها منك صاحب الورشة توصيل السيارة قبل الفجر، وش اسم الشخصية اللي تتصل عليك في نصف الطريق وتقول لك غيّر الخطة وروح للميناء بدل المطار؟',
  },
];
