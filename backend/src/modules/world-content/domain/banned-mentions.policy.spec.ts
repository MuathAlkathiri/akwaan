import { model, Types } from 'mongoose';
import { ContentItemSchema } from '../schemas/content-item.schema';
import { mentionsIsrael, playerVisibleTextsOf } from './banned-mentions.policy';

describe('mentionsIsrael', () => {
  it.each([
    'إسرائيل',
    'اسرائيل',
    'أسرائيل',
    'إسراييل',
    'اسرايل',
    'إسرائل',
    'اسرئيل',
    'إسراءيل',
    'إسرآئيل',
    'إِسْرَائِيل',
    'إســرائيل',
    'إسرائیل',
    'إسرائيلي',
    'اسرائيلية',
    'الإسرائيلي',
    'والاسرائيليين',
    'وإسرائيل',
    'فإسرائيل',
    'بإسرائيل',
    'لإسرائيل',
    'كإسرائيل',
    'للإسرائيليين',
    'وبالإسرائيلية',
    'Israel',
    'ISRAEL',
    'israeli',
    'Israelis',
    'Arab-Israeli',
    "Israel's",
    'Israël',
    // Refused on purpose: the owner's rule is about any mention.
    'بني إسرائيل',
  ])('reads «%s» as a mention', (text) => {
    expect(mentionsIsrael(`وش علاقة ${text} بالموضوع؟`)).toBe(true);
    expect(mentionsIsrael(text)).toBe(true);
  });

  it.each([
    'سورة الإسراء',
    'الإسراء والمعراج',
    'إسراء يلعب',
    'إسرافيل',
    'أسرار',
    'إسراف',
    'أسراب',
    'سراويل',
    'سرايا',
    'أسرى',
    'ديسرائيلي',
    'Disraeli',
    'Is real',
    'Isra',
    'فلسطين',
    '',
  ])('leaves «%s» alone', (text) => {
    expect(mentionsIsrael(text)).toBe(false);
  });
});

describe('playerVisibleTextsOf', () => {
  it('reads the prompt, answers, clues, captions and subject in both languages', () => {
    const texts = playerVisibleTextsOf({
      prompt: { ar: 'سؤال', en: 'question' },
      answerPayload: {
        options: [{ id: 'a', label: { ar: 'خيار' } }],
        acceptedAnswers: ['جواب'],
        splitPayload: { fragments: [{ seat: 1, clue: { ar: 'تلميح' } }] },
      },
      mechanicPayload: { clues: [{ text: { ar: 'دليل' } }] },
      media: { type: 'image', assets: [{ url: 'x', altText: 'وصف' }] },
      revealMedia: { type: 'image', assets: [{ url: 'x', altText: 'كشف' }] },
      metadata: { subject: 'موضوع' },
    });
    expect(texts).toEqual(
      expect.arrayContaining([
        'سؤال',
        'question',
        'خيار',
        'جواب',
        'تلميح',
        'دليل',
        'وصف',
        'كشف',
        'موضوع',
      ]),
    );
  });

  it('reads a stored item, whose parts are Mongoose documents', () => {
    const stored = new (model('BannedMentionsItem', ContentItemSchema))({
      scopeId: new Types.ObjectId(),
      worldId: new Types.ObjectId(),
      prompt: { ar: 'سؤال' },
      answerPayload: {
        mode: 'multiple_choice',
        options: [{ id: 'a', label: { ar: 'خيار' } }],
        correctOptionId: 'a',
      },
      media: { type: 'image', assets: [{ url: '/x', altText: 'وصف' }] },
    });
    expect(playerVisibleTextsOf(stored)).toEqual(
      expect.arrayContaining(['سؤال', 'خيار', 'وصف']),
    );
  });

  it('leaves out file addresses and authoring notes no player sees', () => {
    const texts = playerVisibleTextsOf({
      prompt: { ar: 'وش هذا الطبق؟' },
      mechanicPayload: {
        audioUrl: 'https://example.com/Israeli.mp3',
        provenanceNote: 'from Israeli archive',
        targetIdentityEvidence: 'Israel',
        links: ['https://example.com/israel'],
      },
      media: {
        type: 'image',
        assets: [
          {
            url: '/uploads/Israeli_zaatar.jpg',
            path: 'uploads/Israeli_zaatar.jpg',
            filename: 'Israeli_zaatar.jpg',
          },
        ],
      },
      metadata: { source: 'timesofisrael.com', notes: 'Israel' },
    });
    expect(texts.some(mentionsIsrael)).toBe(false);
  });
});
