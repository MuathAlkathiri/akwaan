import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  FC_IDENTITY_HARD_ONLY,
  walkoutIsUnique,
  FC_PLAYSTYLES,
  enrichFcCards,
  FC_STAT_REFERENCES,
  fcCardBrief,
  fcQuestionDeck,
  hiddenStatFits,
  isRecognisable,
  planFcCardItem,
  positionDistractors,
  settleFcAcceptedAnswers,
  settleFcOptions,
  settleFcPrompt,
  type FcBand,
  type FcCardItemPlan,
} from './fc-card-angles';
import { FC_MASK_SETS } from './fc-card-layout';
import type { FcCardRecord } from './fc-card.policy';

const DATASET = resolve(
  __dirname,
  '../../../../../docs/content/fc-cards/fc_cards.json',
);
const all = (JSON.parse(readFileSync(DATASET, 'utf8')) as { cards: unknown[] })
  .cards;
const deck = fcQuestionDeck(all);
const byId = (id: string) => deck.find((card) => card.cardId === id)!;

const plan = (
  familyKey: string,
  mechanicKey: string,
  variantKey: string | undefined,
  options: { band?: FcBand; seed?: string; cards?: FcCardRecord[] } = {},
) =>
  planFcCardItem({
    familyKey,
    mechanicKey,
    variantKey,
    band: options.band ?? 'medium',
    deck: options.cards ?? deck,
    seed: options.seed ?? 'seed',
    taken: new Set(),
  });

/** Every plan an angle can produce, by walking seeds. */
const many = (
  familyKey: string,
  mechanicKey: string,
  variantKey: string,
  band: FcBand = 'medium',
  n = 60,
) =>
  Array.from({ length: n }, (_, i) =>
    plan(familyKey, mechanicKey, variantKey, { band, seed: `s${i}` }),
  ).filter((p): p is FcCardItemPlan => Boolean(p));

describe('FC card angles (Gate 1, 2026-12-04)', () => {
  it('asks about FC27 Gold Rare and Icon cards only (D-112, D-117)', () => {
    expect(deck).toHaveLength(69);
    expect(new Set(deck.map((card) => card.edition))).toEqual(
      new Set(['fc27']),
    );
    expect(deck.filter((card) => card.rarity === 'icon')).toHaveLength(20);
  });

  it('refuses an angle on a mechanic that is not its home (D-114)', () => {
    expect(plan('card-secrets', 'marhala', 'hidden-stars')).toBeNull();
    expect(
      plan('card-ratings', 'read-your-opponent', 'hidden-stat'),
    ).toBeNull();
    expect(
      plan('masked-player-card', 'read-your-opponent', undefined),
    ).toBeNull();
  });

  it('draws the walkout from a mask that leaves only badges, rating and position', () => {
    expect(FC_MASK_SETS.walkout).toEqual(
      expect.arrayContaining(['face', 'name', 'pac', 'playStyle']),
    );
    expect(FC_MASK_SETS.walkout).not.toContain('nationFlag');
    expect(FC_MASK_SETS.walkout).not.toContain('clubBadge');
    expect(plan('masked-player-card', 'marhala', 'walkout')).toBeNull();
  });

  describe('card-profile (marhala)', () => {
    it('always removes face, name, club and league; the flag moves the band', () => {
      for (const band of ['easy', 'medium', 'hard'] as const) {
        for (const p of many(
          'masked-player-card',
          'marhala',
          'card-profile',
          band,
        )) {
          expect(p.hide).toEqual(
            expect.arrayContaining(['face', 'name', 'clubBadge', 'leagueLogo']),
          );
          expect(p.band).toBe(band);
          expect(isRecognisable(p.card)).toBe(true);
          if (band === 'easy') expect(p.hide).not.toContain('nationFlag');
          if (band === 'medium') expect(p.hide).toContain('nationFlag');
        }
      }
    });

    it("keeps women's cards and flag-position twins out of easy", () => {
      const easy = many(
        'masked-player-card',
        'marhala',
        'card-profile',
        'easy',
      );
      expect(easy.length).toBeGreaterThan(0);
      for (const p of easy) {
        expect(FC_IDENTITY_HARD_ONLY).not.toContain(p.cardId);
        expect(['fc27:5003', 'fc27:167135']).not.toContain(p.cardId);
      }
      const hard = many(
        'masked-player-card',
        'marhala',
        'card-profile',
        'hard',
      );
      for (const p of hard) {
        const twin = !FC_IDENTITY_HARD_ONLY.includes(p.cardId);
        // A famous twin loses its flag too; a hard-only card keeps it.
        expect(p.hide.includes('nationFlag')).toBe(twin);
      }
    });

    it('does not accept a short name another card shares («Henry»)', () => {
      const henry = byId('fc27:1625');
      const p = plan('masked-player-card', 'marhala', 'card-profile', {
        band: 'medium',
        cards: deck.filter(
          (card) => card.cardId === henry.cardId || !isRecognisable(card),
        ),
      })!;
      expect(p.cardId).toBe('fc27:1625');
      expect(p.answer).toMatchObject({ kind: 'name', ambiguous: ['henry'] });
      const answers = settleFcAcceptedAnswers(
        p,
        ['Henry', 'تيري هنري', 'Thierry Henry'],
        10,
      );
      expect(answers).not.toContain('Henry');
      expect(answers).toEqual(
        expect.arrayContaining(['تيري هنري', 'Thierry Henry']),
      );
    });

    it('puts the recorded full name first when Data provides one', () => {
      const cards = deck.map((card) =>
        card.cardId === 'fc27:254642'
          ? { ...card, fullName: 'Ferenc Puskás' }
          : card,
      );
      const p = plan('masked-player-card', 'marhala', 'card-profile', {
        band: 'easy',
        cards: cards.filter(
          (card) => card.cardId === 'fc27:254642' || !isRecognisable(card),
        ),
      })!;
      expect(settleFcAcceptedAnswers(p, ['بوشكاش'], 10)).toEqual([
        'Ferenc Puskás',
        'Puskas',
        'بوشكاش',
      ]);
    });
  });

  describe('hidden-playstyle (read-your-opponent)', () => {
    it('hides the PlayStyle+ and never offers one the card owns', () => {
      for (const p of many(
        'card-secrets',
        'read-your-opponent',
        'hidden-playstyle',
      )) {
        expect(p.hide).toEqual(['playStyle']);
        const owned = p.card.playStyles.map((s) => s.key);
        expect(p.card.playStyles.filter((s) => s.plus)).toHaveLength(1);
        if (p.answer.kind !== 'choice') throw new Error('choice');
        expect(p.answer.distractorPool).not.toContain(p.answer.correct);
        expect(p.answer.distractorPool.length).toBeGreaterThanOrEqual(3);
        for (const key of owned) {
          expect(p.answer.distractorPool.join('|').toLowerCase()).not.toContain(
            `${key}+`,
          );
        }
      }
    });

    it('reads ordinary PlayStyles when Data records them', () => {
      const zlatan = byId('fc27:41236');
      const withOrdinary = {
        ...zlatan,
        playStyles: [...zlatan.playStyles, { key: 'acrobatic', plus: false }],
      };
      const p = plan('card-secrets', 'read-your-opponent', 'hidden-playstyle', {
        cards: [withOrdinary],
      })!;
      if (p.answer.kind !== 'choice') throw new Error('choice');
      expect(p.answer.correct).toBe('Power Shot+');
      expect(p.answer.distractorPool).not.toContain('Acrobatic+');
      expect(p.notes.ordinaryPlayStylesKnown).toBe(true);
    });
  });

  it('hidden-stars offers 2–5 and asks about one of the two', () => {
    const plans = many('card-secrets', 'read-your-opponent', 'hidden-stars');
    expect(new Set(plans.map((p) => p.starsOf))).toEqual(
      new Set(['skillMoves', 'weakFoot']),
    );
    for (const p of plans) {
      expect(p.hide).toEqual(['skillWeakFoot']);
      const options = settleFcOptions(p, [], 'x');
      expect(options.options.map((o) => o.label)).toEqual([
        '2★',
        '3★',
        '4★',
        '5★',
      ]);
      const correct = options.options.find(
        (o) => o.id === options.correctOptionId,
      );
      expect(correct?.label).toBe(`${p.card[p.starsOf!]}★`);
    }
  });

  it('hidden-position never offers a position printed on the card', () => {
    const gullit = byId('fc27:214100');
    expect(positionDistractors(gullit)).not.toEqual(
      expect.arrayContaining(['CB']),
    );
    for (const p of many(
      'card-secrets',
      'read-your-opponent',
      'hidden-position',
    )) {
      expect(p.hide).toEqual(['position', 'altPositions']);
      if (p.answer.kind !== 'choice') throw new Error('choice');
      for (const alt of p.card.altPositions)
        expect(p.answer.distractorPool).not.toContain(alt);
      const settled = settleFcOptions(
        p,
        [
          { label: p.card.altPositions[0] ?? 'GK' },
          { label: 'X' },
          { label: 'Y' },
        ],
        'x',
      );
      expect(settled.source).toBe('engine');
      expect(settled.options).toHaveLength(4);
    }
  });

  it('hidden-stat asks a stat worth estimating, on one 20–99 slider', () => {
    const plans = many('card-ratings', 'closest', 'hidden-stat');
    expect(new Set(plans.map((p) => p.cardId)).size).toBeGreaterThan(20);
    for (const p of plans) {
      if (p.answer.kind !== 'value') throw new Error('value');
      expect(p.hide).toEqual([p.answer.stat]);
      expect(p.answer.value).toBe(p.card.stats[p.answer.stat]);
      expect(hiddenStatFits(p.answer.value)).toBe(true);
      expect(p.answer.slider).toEqual({ min: 20, max: 99, step: 1 });
    }
  });

  it('between-cards puts the answer strictly between two fixed references', () => {
    for (const p of many('card-ratings', 'closest', 'between-cards')) {
      if (p.answer.kind !== 'value') throw new Error('value');
      const refs = FC_STAT_REFERENCES[p.answer.stat];
      expect([refs.low, refs.high]).not.toContain(p.cardId);
      expect(p.answer.slider.min).toBe(byId(refs.low).stats[p.answer.stat]);
      expect(p.answer.slider.max).toBe(byId(refs.high).stats[p.answer.stat]);
      expect(p.answer.value).toBeGreaterThan(p.answer.slider.min);
      expect(p.answer.value).toBeLessThan(p.answer.slider.max);
      expect(p.answer.slider.leftAnchor).toBe(byId(refs.low).name);
      expect(p.factualClaims).toHaveLength(3);
    }
  });

  it('does not repeat a card for an angle inside one batch while others remain', () => {
    const taken = new Set<string>();
    const ids = Array.from(
      { length: 8 },
      (_, i) =>
        planFcCardItem({
          familyKey: 'card-secrets',
          mechanicKey: 'read-your-opponent',
          variantKey: 'hidden-stars',
          band: 'medium',
          deck,
          seed: `job:${i}`,
          taken,
        })!.cardId,
    );
    expect(new Set(ids).size).toBe(8);
  });

  it('spreads a stat batch across cards before asking a card twice', () => {
    for (const variantKey of ['hidden-stat', 'between-cards']) {
      const taken = new Set<string>();
      const ids = Array.from(
        { length: 8 },
        (_, i) =>
          planFcCardItem({
            familyKey: 'card-ratings',
            mechanicKey: 'closest',
            variantKey,
            band: 'medium',
            deck,
            seed: `job:${i}`,
            taken,
          })!.cardId,
      );
      expect(new Set(ids).size).toBe(8);
    }
  });

  describe('settling what the model wrote', () => {
    const stat = plan('card-ratings', 'closest', 'hidden-stat', { seed: 'a' })!;
    const stars = plan('card-secrets', 'read-your-opponent', 'hidden-stars', {
      seed: 'b',
    })!;

    it('keeps a good prompt and replaces one that states the answer', () => {
      if (stat.answer.kind !== 'value') throw new Error('value');
      const code = {
        pac: 'PAC',
        sho: 'SHO',
        pas: 'PAS',
        dri: 'DRI',
        def: 'DEF',
        phy: 'PHY',
      }[stat.answer.stat];
      expect(
        settleFcPrompt(stat, `كم ${code} في هالبطاقة؟`, 's'),
      ).toMatchObject({
        source: 'model',
      });
      expect(
        settleFcPrompt(stat, `${code} ${stat.answer.value}؟ صح؟`, 's'),
      ).toMatchObject({ source: 'template', reason: 'PROMPT_STATES_ANSWER' });
      expect(settleFcPrompt(stat, 'كم رقمها؟', 's')).toMatchObject({
        source: 'template',
        reason: 'PROMPT_MISSING_STAT',
      });
      expect(settleFcPrompt(stat, '', 's').prompt).not.toContain('{STAT}');
    });

    it('holds a stars prompt to the one it was planned to ask', () => {
      const wrong =
        stars.starsOf === 'skillMoves'
          ? 'قدمه الضعيفة كم نجمة؟'
          : 'كم نجمة مهارات عنده؟';
      const settled = settleFcPrompt(stars, wrong, 's');
      expect(settled.source).toBe('template');
      expect(settled.prompt).toMatch(
        stars.starsOf === 'skillMoves' ? /مهار/ : /الضعيف/,
      );
    });

    it('keeps the model’s three distractors only when every one is allowed', () => {
      const ps = plan(
        'card-secrets',
        'read-your-opponent',
        'hidden-playstyle',
        {
          seed: 'c',
        },
      )!;
      if (ps.answer.kind !== 'choice') throw new Error('choice');
      const pool = ps.answer.distractorPool;
      const chosen = [pool[2], pool[0], pool[1]];
      const ok = settleFcOptions(
        ps,
        [ps.answer.correct, ...chosen].map((label, i) => ({
          id: `${i}`,
          label,
        })),
        'c',
      );
      expect(ok.source).toBe('model');
      expect(ok.options.map((o) => o.label).sort()).toEqual(
        [ps.answer.correct, ...chosen].sort(),
      );
      const bad = settleFcOptions(
        ps,
        [
          { label: ps.answer.correct },
          { label: 'Made Up+' },
          { label: pool[0] },
          { label: pool[1] },
        ],
        'c',
      );
      expect(bad.source).toBe('engine');
      expect(bad.options.find((o) => o.id === bad.correctOptionId)?.label).toBe(
        ps.answer.correct,
      );
    });
  });

  it('briefs the model with the card, the hidden slots and the answer', () => {
    const p = plan('card-secrets', 'read-your-opponent', 'hidden-position', {
      seed: 'd',
    })!;
    const brief = fcCardBrief(p);
    expect(brief).toContain(p.cardId);
    expect(brief).toContain('position, altPositions');
    expect(brief).toContain(`«${p.card.position}»`);
    expect(brief).toContain('leave every image field empty');
  });

  describe("with Data's full names and ordinary PlayStyles", () => {
    const file = resolve(
      __dirname,
      '../../../../../content-sources/video-games/fifa/fc27-fullnames-playstyles.json',
    );
    const data = existsSync(file)
      ? (JSON.parse(readFileSync(file, 'utf8')) as {
          playStyleDisplay: Record<string, string>;
          cards: Array<{
            cardId: string;
            fullName?: string;
            playStylesOrdinary?: string[];
          }>;
        })
      : null;
    const enriched = data ? enrichFcCards(deck, data.cards) : deck;
    (data ? it : it.skip)('knows every FC27 PlayStyle Data recorded', () => {
      expect(Object.keys(FC_PLAYSTYLES).sort()).toEqual(
        Object.keys(data!.playStyleDisplay).sort(),
      );
      for (const card of enriched)
        for (const style of card.playStyles)
          expect(FC_PLAYSTYLES[style.key]).toBeDefined();
    });
    (data ? it : it.skip)('tells the two Henrys apart by full name', () => {
      const henry = enriched.find((c) => c.cardId === 'fc27:1625')!;
      expect(henry.fullName).toBe('Thierry Henry');
      const p = plan('masked-player-card', 'marhala', 'card-profile', {
        cards: enriched.filter(
          (c) => c.cardId === 'fc27:1625' || !isRecognisable(c),
        ),
      })!;
      expect(settleFcAcceptedAnswers(p, ['Henry', 'هنري'], 10)[0]).toBe(
        'Thierry Henry',
      );
      expect(settleFcAcceptedAnswers(p, ['Henry'], 10)).not.toContain('Henry');
    });
    (data ? it : it.skip)(
      'never offers a PlayStyle the card owns, plus or not',
      () => {
        const plans = Array.from({ length: 60 }, (_, i) =>
          plan('card-secrets', 'read-your-opponent', 'hidden-playstyle', {
            seed: `e${i}`,
            cards: enriched,
          }),
        ).filter((p): p is FcCardItemPlan => Boolean(p));
        expect(new Set(plans.map((p) => p.cardId)).size).toBeGreaterThan(15);
        for (const p of plans) {
          if (p.answer.kind !== 'choice') throw new Error('choice');
          expect(p.notes.ordinaryPlayStylesKnown).toBe(true);
          for (const style of p.card.playStyles)
            expect(p.answer.distractorPool).not.toContain(
              `${FC_PLAYSTYLES[style.key].name}+`,
            );
          expect(p.answer.distractorPool.length).toBeGreaterThanOrEqual(3);
        }
      },
    );
  });

  describe('walkout (bomb) over the D-119 Golds', () => {
    const file = resolve(
      __dirname,
      '../../../../../content-sources/video-games/fifa/fc27-gold-rare-import.json',
    );
    const golds = existsSync(file)
      ? (JSON.parse(readFileSync(file, 'utf8')) as { cards: unknown[] }).cards
      : [];
    const wide = fcQuestionDeck([...all, ...golds]);
    const name = (n: string) =>
      wide.find((card) => (card.fullName ?? card.name).includes(n))!;

    (golds.length ? it : it.skip)('adds the Golds, and no goalkeeper', () => {
      expect(wide).toHaveLength(69 + 157);
      expect(wide.some((card) => card.position === 'GK')).toBe(false);
    });

    (golds.length ? it : it.skip)(
      'never asks a card whose flag, club, position and rating another card shares',
      () => {
        for (const [a, b] of [
          ['Bonmatí', 'Pedri'],
          ['Bogle', 'Justin'],
        ]) {
          expect(walkoutIsUnique(name(a), wide)).toBe(false);
          expect(walkoutIsUnique(name(b), wide)).toBe(false);
        }
        const plans = Array.from({ length: 80 }, (_, i) =>
          plan('masked-player-card', 'bomb', 'walkout', {
            seed: `w${i}`,
            cards: wide,
          }),
        ).filter((p): p is FcCardItemPlan => Boolean(p));
        expect(new Set(plans.map((p) => p.cardId)).size).toBeGreaterThan(30);
        for (const p of plans) {
          expect(p.card.rarity).toBe('gold-rare');
          expect(isRecognisable(p.card)).toBe(true);
          expect(walkoutIsUnique(p.card, wide)).toBe(true);
          expect(p.hide).toEqual([...FC_MASK_SETS.walkout]);
          expect(
            (p.card as { extra?: { gender?: string } }).extra?.gender,
          ).not.toBe('female');
          expect(settleFcPrompt(p, 'مين هالنجم؟', 'x')).toMatchObject({
            prompt: 'مين هذا اللاعب؟',
            source: 'template',
          });
        }
      },
    );
  });
});
