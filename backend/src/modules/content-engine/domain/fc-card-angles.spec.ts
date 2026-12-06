import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  FC27_POSITIONS,
  FC_ANGLE_TEMPLATES,
  FC_ANGLE_TEMPLATES_FEMALE,
  walkoutIsUnique,
  FC_PLAYSTYLES,
  enrichFcCards,
  fcCardBrief,
  fcFame,
  fcGender,
  fcArabicName,
  fcComparisonDeck,
  fcIdentityFit,
  identityChoices,
  fcPositionGroup,
  fcRecordedFame,
  fcStatReferenceLists,
  isAnchorPosition,
  isReferenceFamous,
  isStatReference,
  playsEverywhere,
  positionInDoubt,
  rankPlayStyleDistractors,
  fcQuestionDeck,
  hiddenStatFits,
  isRecognisable,
  planFcCardItem,
  positionDistractors,
  settleFcOptions,
  settleFcPrompt,
  type FcBand,
  type FcCardItemPlan,
} from './fc-card-angles';
import { FC_MASK_SETS } from './fc-card-layout';
import {
  readEnrichmentFile,
  readIconList,
} from '../application/fc-card-question.service';
import type { FcCardRecord } from './fc-card.policy';

const DATASET = resolve(
  __dirname,
  '../../../../../docs/content/fc-cards/fc_cards.json',
);
const all = (JSON.parse(readFileSync(DATASET, 'utf8')) as { cards: unknown[] })
  .cards;
// Data's fame tiers and genders (fc27-card-meta.json) are part of the deck
// the engine plans from: without them every card is niche.
const META = resolve(
  __dirname,
  '../../../../../content-sources/video-games/fifa/fc27-card-meta.json',
);
const meta = [
  ...readEnrichmentFile(META),
  ...readEnrichmentFile(
    resolve(
      __dirname,
      '../../../../../content-sources/video-games/fifa/fc27-fullnames-playstyles.json',
    ),
  ),
  ...readEnrichmentFile(
    resolve(
      __dirname,
      '../../../../../content-sources/video-games/fifa/fc27-ar-names.json',
    ),
  ),
];
const iconList = readIconList(
  resolve(
    __dirname,
    '../../../../../content-sources/video-games/fifa/fc27-icons-list.json',
  ),
);
const deck = enrichFcCards(fcQuestionDeck(all), meta);
const GOLDS = resolve(
  __dirname,
  '../../../../../content-sources/video-games/fifa/fc27-gold-rare-import.json',
);
/** The 226 the engine plans from after D-119, with Data's fame. */
const fullDeck = existsSync(GOLDS)
  ? enrichFcCards(
      fcQuestionDeck([
        ...all,
        ...(JSON.parse(readFileSync(GOLDS, 'utf8')) as { cards: unknown[] })
          .cards,
      ]),
      meta,
    )
  : deck;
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
    iconList,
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
          expect(fcFame(p.card)).not.toBe('obscure');
          if (band !== 'medium') expect(p.hide).not.toContain('nationFlag');
          if (band === 'medium') expect(p.hide).toContain('nationFlag');
        }
      }
    });

    it('bands by fame, twin and fingerprint; the flag goes only with a fingerprint', () => {
      const known = fcComparisonDeck(deck);
      for (const band of ['easy', 'medium', 'hard'] as const)
        for (const p of many(
          'masked-player-card',
          'marhala',
          'card-profile',
          band,
        )) {
          const fit = fcIdentityFit(p.card, known, iconList);
          expect(fit.bands).toContain(band);
          expect(fcFame(p.card)).not.toBe('obscure');
          expect(p.hide.includes('nationFlag')).toBe(band === 'medium');
          if (band === 'medium') expect(fit.fingerprint).not.toBeNull();
          if (band === 'easy') expect(fit.twin).toBe(false);
        }
      // Cafu and Carlos Alberto: Brazil, RB — twins, never easy.
      for (const id of ['fc27:5003', 'fc27:167135']) {
        const fit = fcIdentityFit(byId(id), known);
        expect(fit.twin).toBe(true);
        expect(fit.bands).not.toContain('easy');
      }
      // Mbappé's PAC 96 stands two clear of every other known ST.
      expect(fcIdentityFit(byId('fc27:231747'), known).fingerprint).toBe(
        'top-pac',
      );
    });

    it('counts only a fingerprint a follower would know (ANGLES.md v2.1)', () => {
      const known = deck.filter(isRecognisable);
      // (ج) Gullit, CAM with CB.
      expect(playsEverywhere(byId('fc27:214100'))).toBe(true);
      expect(fcIdentityFit(byId('fc27:214100'), known).fingerprint).toMatch(
        /^(top-|five-five|plays-everywhere)/,
      );
      // (أ) the top end only: a stat at the bottom never counts.
      const slowest = {
        ...byId('fc27:231747'),
        cardId: 'fc27:900001',
        nationId: '0',
        stats: { pac: 40, sho: 70, pas: 70, dri: 70, def: 30, phy: 70 },
        skillMoves: 3,
        weakFoot: 3,
        altPositions: [],
      };
      expect(fcIdentityFit(slowest, known).fingerprint).toBeNull();
      // (أ) needs 90+: two clear at 88 is not a fingerprint.
      const peers = known.filter((c) => c.position === 'ST');
      const topSho = Math.max(...peers.map((c) => c.stats.sho));
      expect(
        fcIdentityFit(
          { ...slowest, stats: { ...slowest.stats, sho: topSho + 2 } },
          known,
        ).fingerprint,
      ).toBe(topSho + 2 >= 90 ? 'top-sho' : null);
      // (ب) 5★/5★ alone among the position.
      const fiveFive = known.some(
        (c) => c.position === 'ST' && c.skillMoves === 5 && c.weakFoot === 5,
      );
      expect(
        fcIdentityFit({ ...slowest, skillMoves: 5, weakFoot: 5 }, known)
          .fingerprint,
      ).toBe(fiveFive ? null : 'five-five');
    });

    it("judges women's cards by fame like any other, in feminine wording", () => {
      const known = fcComparisonDeck(fullDeck);
      const sawa = fullDeck.find(
        (card) =>
          fcGender(card) === 'female' &&
          fcIdentityFit(card, known, iconList).bands.length > 0,
      )!;
      expect(sawa).toBeDefined();
      const fit = fcIdentityFit(sawa, known, iconList);
      const p = plan('masked-player-card', 'marhala', 'card-profile', {
        band: fit.bands[0],
        cards: fullDeck,
        seed: 'sawa',
      });
      const women = Array.from({ length: 80 }, (_, i) =>
        plan('masked-player-card', 'marhala', 'card-profile', {
          band: fit.bands[0],
          seed: `w${i}`,
          cards: fullDeck,
        }),
      ).filter((x) => x && fcGender(x.card) === 'female');
      expect(women.length + (p ? 1 : 0)).toBeGreaterThan(0);
      const woman = women[0] ?? p!;
      const fallback = settleFcPrompt(woman, '', 'f');
      expect(fallback.source).toBe('template');
      expect(fallback.prompt).not.toMatch(/وجهه|مين هو|هذا اللاعب|صاحب هال/);
      expect(fcCardBrief(woman)).toContain('THE PLAYER ON THE CARD IS A WOMAN');
    });

    it('calls a card known by the owner’s rule only: Icon or 85+ (OWNER_ANSWERS §3)', () => {
      expect(fcFame(byId('fc27:231747'))).toBe('known');
      expect(fcFame(byId('fc27:227006'))).toBe('known'); // Sawa, Icon
      const gold84 = { ...byId('fc27:231747'), rating: 84 };
      expect(fcFame(gold84)).toBe('obscure');
      // Data's tier is read and reported, never used.
      expect(
        fcFame({ ...byId('fc27:231747'), fameTier: 'niche' } as FcCardRecord),
      ).toBe('known');
      expect(
        fcRecordedFame({ ...gold84, fameTier: 'household' } as FcCardRecord),
      ).toBe('known');
      expect(fcFame({ ...gold84, fameTier: 'household' } as FcCardRecord)).toBe(
        'obscure',
      );
      // Women follow the same rule.
      for (const card of fullDeck)
        expect(fcFame(card)).toBe(
          card.rarity === 'icon' || card.rating >= 85 ? 'known' : 'obscure',
        );
    });

    it('keeps a card asked «who is this?» out of every other angle of the batch', () => {
      const taken = new Set<string>();
      const asked = Array.from({ length: 6 }, (_, i) =>
        planFcCardItem({
          familyKey: 'masked-player-card',
          mechanicKey: 'marhala',
          variantKey: 'card-profile',
          band: 'easy',
          deck,
          seed: `id:${i}`,
          taken,
        }),
      ).map((p) => p!.cardId);
      const shown = (
        [
          ['card-secrets', 'read-your-opponent', 'hidden-playstyle'],
          ['card-secrets', 'read-your-opponent', 'hidden-stars'],
          ['card-secrets', 'read-your-opponent', 'hidden-position'],
          ['card-ratings', 'closest', 'hidden-stat'],
          ['card-ratings', 'closest', 'between-cards'],
        ] as const
      ).flatMap(([familyKey, mechanicKey, variantKey]) =>
        Array.from({ length: 8 }, (_, i) =>
          planFcCardItem({
            familyKey,
            mechanicKey,
            variantKey,
            band: 'medium',
            deck,
            seed: `${variantKey}:${i}`,
            taken,
          }),
        ),
      );
      for (const p of shown) if (p) expect(asked).not.toContain(p.cardId);
    });

    it('offers the printed name and three close printed names, in Latin (D-123, owner 2026-12-05)', () => {
      const arabic = (label: string) => /[\u0600-\u06FF]/.test(label);
      for (const band of ['easy', 'medium', 'hard'] as const)
        for (const p of many(
          'masked-player-card',
          'marhala',
          'card-profile',
          band,
        )) {
          if (p.answer.kind !== 'choice') throw new Error('choice');
          const { correct, distractorPool } = p.answer;
          expect(distractorPool.length).toBeGreaterThanOrEqual(3);
          expect(distractorPool.length).toBeLessThanOrEqual(6);
          expect(distractorPool).not.toContain(correct);
          expect(arabic(correct)).toBe(false);
          expect([p.card.name, p.card.fullName]).toContain(correct);
          for (const label of distractorPool) expect(arabic(label)).toBe(false);
          const settled = settleFcOptions(p, [], `o-${p.cardId}`);
          expect(settled.options.map((o) => o.id)).toEqual([
            'a',
            'b',
            'c',
            'd',
          ]);
          expect(
            settled.options.find((o) => o.id === settled.correctOptionId)
              ?.label,
          ).toBe(correct);
          expect(new Set(settled.options.map((o) => o.label)).size).toBe(4);
          expect(fcCardBrief(p)).toContain(`marhalaDifficulty MUST be "${band}"`);
        }
    });

    it('draws wrong names from the same gender and line, nearer for a harder band', () => {
      const card = byId('fc27:231747'); // Mbappé
      const hard = identityChoices(card, deck, 'hard')!;
      const easy = identityChoices(card, deck, 'easy')!;
      expect(hard).not.toBeNull();
      expect(hard.correct).toBe(easy.correct);
      expect(hard.distractorPool).not.toEqual(easy.distractorPool);
      expect(hard.script).toBe('latin');
      for (const label of hard.distractorPool) {
        const other = deck.find(
          (c) => c.name === label || c.fullName === label,
        )!;
        expect(fcGender(other)).toBe(fcGender(card));
        expect(fcPositionGroup(other.position)).toBe(
          fcPositionGroup(card.position),
        );
        expect(isRecognisable(other)).toBe(true);
      }
    });

    it('keeps the model\'s three wrong names only when the engine allows them', () => {
      const p = plan('masked-player-card', 'marhala', 'card-profile', {
        band: 'hard',
        seed: 'm',
      })!;
      if (p.answer.kind !== 'choice') throw new Error('choice');
      const own = settleFcOptions(
        p,
        p.answer.distractorPool.slice(0, 3).map((label, i) => ({
          id: String(i),
          label,
        })),
        'm',
      );
      expect(own.source).toBe('model');
      const invented = settleFcOptions(
        p,
        [{ label: 'Pelé' }, { label: 'Maradona' }, { label: 'Zico' }],
        'm',
      );
      expect(invented.source).toBe('engine');
    });

    it('does not let the prompt name the player', () => {
      const p = plan('masked-player-card', 'marhala', 'card-profile', {
        band: 'hard',
        seed: 'leak',
      })!;
      if (p.answer.kind !== 'choice') throw new Error('choice');
      expect(
        settleFcPrompt(p, `مين هذا؟ ${p.card.name}؟`, 'x').reason,
      ).toBe('PROMPT_STATES_ANSWER');
      expect(settleFcPrompt(p, `مين ${p.answer.correct}؟`, 'x').reason).toBe(
        'PROMPT_STATES_ANSWER',
      );
    });

    it('writes a short name another card shares in full («Henry»)', () => {
      const henry = byId('fc27:1625');
      const other = {
        ...byId('fc27:239085'),
        cardId: 'fc27:999999',
        name: 'Henry',
        arName: undefined,
      } as FcCardRecord;
      const choices = identityChoices(
        { ...henry, arName: undefined } as FcCardRecord,
        [...deck.map((c) => ({ ...c, arName: undefined }) as FcCardRecord), other],
        'hard',
      );
      if (henry.fullName) expect(choices?.correct).toBe(henry.fullName);
      expect(choices?.distractorPool ?? []).not.toContain('Henry');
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
      for (const option of settled.options)
        expect(FC27_POSITIONS).toContain(option.label);
      expect(positionInDoubt(p.card)).toBe(true);
      // ANGLES.md v2.1: one wrong option on the card's line or next to it.
      expect(
        p.answer.distractorPool.some((pos) => isAnchorPosition(p.card, pos)),
      ).toBe(true);
      for (const pos of p.answer.distractorPool)
        expect(positionDistractors(p.card)).toContain(pos);
    }
  });

  it('hidden-position offers the eleven FC27 positions only, and only where in doubt', () => {
    const all = Object.values(
      deck.reduce<Record<string, string[]>>((acc, card) => {
        acc[card.cardId] = positionDistractors(card);
        return acc;
      }, {}),
    ).flat();
    for (const banned of ['CF', 'LWB', 'RWB', 'LF', 'RF'])
      expect(all).not.toContain(banned);
    // Müller, Puskás and Haaland: strikers with nothing to doubt.
    for (const id of ['fc27:190048', 'fc27:254642', 'fc27:239085'])
      if (deck.some((card) => card.cardId === id))
        expect(positionInDoubt(byId(id))).toBe(false);
    expect(positionInDoubt(byId('fc27:214100'))).toBe(true);
    // One option set is never offered twice in a batch.
    const taken = new Set<string>();
    const sets = Array.from({ length: 8 }, (_, i) =>
      planFcCardItem({
        familyKey: 'card-secrets',
        mechanicKey: 'read-your-opponent',
        variantKey: 'hidden-position',
        band: 'medium',
        deck,
        seed: `pos:${i}`,
        taken,
      }),
    )
      .filter((p): p is FcCardItemPlan => Boolean(p))
      .map((p) =>
        p.answer.kind === 'choice'
          ? [p.answer.correct, ...p.answer.distractorPool].sort().join('|')
          : '',
      );
    expect(new Set(sets).size).toBe(sets.length);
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

  it('between-cards frames the answer with two known cards of its position group', () => {
    const lists = fcStatReferenceLists(deck);
    const plans = many('card-ratings', 'closest', 'between-cards');
    expect(plans.length).toBeGreaterThan(20);
    for (const p of plans) {
      if (p.answer.kind !== 'value' || !p.answer.references)
        throw new Error('value with references');
      const group = fcPositionGroup(p.card.position)!;
      const list = lists[group]![p.answer.stat]!;
      expect(list.length).toBeGreaterThanOrEqual(5);
      expect(list.length).toBeLessThanOrEqual(8);
      const [low, high] = p.answer.references;
      expect(list.map((c) => c.cardId)).toEqual(
        expect.arrayContaining([low.cardId, high.cardId]),
      );
      expect([low.cardId, high.cardId]).not.toContain(p.cardId);
      const { min, max } = p.answer.slider;
      expect(max - min).toBeGreaterThanOrEqual(6);
      expect(max - min).toBeLessThanOrEqual(25);
      expect(p.answer.value).toBeGreaterThanOrEqual(min + 2);
      expect(p.answer.value).toBeLessThanOrEqual(max - 2);
      expect(Math.abs(p.answer.value - (min + max) / 2)).toBeGreaterThan(1);
      expect(p.factualClaims).toHaveLength(3);
      // A striker's DEF and a defender's SHO get no list.
      expect(
        (group === 'forward' && p.answer.stat === 'def') ||
          (group === 'centre-back' && p.answer.stat === 'sho'),
      ).toBe(false);
    }
  });

  it('never asks in hidden-stat a (card, stat) printed on an angle-7 slider', () => {
    for (const p of many(
      'card-ratings',
      'closest',
      'hidden-stat',
      'medium',
      120,
    )) {
      if (p.answer.kind !== 'value') throw new Error('value');
      expect(isStatReference(deck, p.card, p.answer.stat)).toBe(false);
    }
  });

  it('uses no reference or pair more than twice in a batch', () => {
    const taken = new Set<string>();
    const refs = Array.from({ length: 8 }, (_, i) =>
      planFcCardItem({
        familyKey: 'card-ratings',
        mechanicKey: 'closest',
        variantKey: 'between-cards',
        band: 'medium',
        deck,
        seed: `ref:${i}`,
        taken,
      }),
    )
      .filter((p): p is FcCardItemPlan => Boolean(p))
      .flatMap((p) =>
        p.answer.kind === 'value'
          ? p.answer.references!.map((r) => r.cardId)
          : [],
      );
    const counts = refs.reduce<Record<string, number>>(
      (acc, id) => ({ ...acc, [id]: (acc[id] ?? 0) + 1 }),
      {},
    );
    for (const n of Object.values(counts)) expect(n).toBeLessThanOrEqual(2);
  });

  it('offers CDM only to a card that defends, even on its own line (REVIEW.md round 2)', () => {
    for (const card of fullDeck)
      if (card.stats.def < 70)
        expect(positionDistractors(card)).not.toContain('CDM');
    const messi = fullDeck.find((c) => c.cardId === 'fc27:158023')!;
    expect(positionDistractors(messi)).not.toContain('CDM');
  });

  it('offers Long Throw+ to full-backs only (not Baresi)', () => {
    const baresi = byId('fc27:166906');
    expect(
      rankPlayStyleDistractors(baresi, 'intercept', new Set(['intercept'])),
    ).not.toContain('Long Throw+');
    const back = fullDeck.find(
      (c) => c.position === 'RB' || c.position === 'LB',
    )!;
    const own = new Set(back.playStyles.map((x) => x.key));
    if (!own.has('longthrow'))
      expect(rankPlayStyleDistractors(back, 'intercept', own)).toContain(
        'Long Throw+',
      );
  });

  it('builds back-line reference lists from household and 1000-view known cards (ANGLES.md v2.2)', () => {
    const lists = fcStatReferenceLists(fullDeck);
    for (const group of ['centre-back', 'full-back'] as const) {
      const def = lists[group]?.def;
      expect(def?.length).toBeGreaterThanOrEqual(5);
      for (const card of def!) {
        expect(isReferenceFamous(card, group)).toBe(true);
        if (fcFame(card) !== 'known')
          expect(
            (card as { wikiAvgDailyViews?: number }).wikiAvgDailyViews,
          ).toBeGreaterThanOrEqual(1000);
      }
    }
    // The front groups stay household only.
    for (const card of lists.forward!.pac!) expect(fcFame(card)).toBe('known');
  });

  it('writes the slider ends in Data’s Arabic, else the Latin name (ANGLES.md v2)', () => {
    const plans = Array.from({ length: 40 }, (_, i) =>
      plan('card-ratings', 'closest', 'between-cards', {
        seed: `ar${i}`,
        cards: fullDeck,
      }),
    ).filter((p): p is FcCardItemPlan => Boolean(p));
    expect(plans.length).toBeGreaterThan(10);
    let arabic = 0;
    for (const p of plans) {
      if (p.answer.kind !== 'value') throw new Error('value');
      for (const [anchor, ref] of [
        [p.answer.slider.leftAnchor, p.answer.references![0]],
        [p.answer.slider.rightAnchor, p.answer.references![1]],
      ] as const) {
        expect(anchor).toBe(ref.arName ?? ref.name);
        if (ref.arName) {
          arabic += 1;
          expect(anchor).toMatch(/^[\u0600-\u06FF ]+$/);
        }
      }
      // Display only: the Arabic never joins the accepted answers.
    }
    expect(arabic).toBeGreaterThan(plans.length);
    const [enriched] = enrichFcCards(
      [byId('fc27:214100')],
      [{ cardId: 'fc27:214100', arName: 'raw', arNameClean: 'رود خوليت' }],
    );
    expect(fcArabicName(enriched)).toBe('رود خوليت');
    const [none] = enrichFcCards(
      [{ ...byId('fc27:214100'), arName: undefined } as FcCardRecord],
      [{ cardId: 'fc27:214100', arName: 'raw', arNameClean: null }],
    );
    expect(fcArabicName(none)).toBeUndefined();
  });

  it('runs angle 1 checks against the full FC27 Icon list (stats included)', () => {
    expect(iconList.length).toBeGreaterThan(100);
    expect(iconList.every((icon) => icon.stats)).toBe(true);
    const known = fcComparisonDeck(fullDeck);
    // Mbappé's PAC 96 still stands two clear of every ST Icon.
    expect(
      fcIdentityFit(byId('fc27:231747'), known, iconList).fingerprint,
    ).toBe('top-pac');
    // A Gold ST at PAC 93 is not top once the Icons count.
    const fast = {
      ...byId('fc27:231747'),
      cardId: 'fc27:900002',
      stats: { pac: 93, sho: 70, pas: 70, dri: 70, def: 30, phy: 70 },
      skillMoves: 3,
      weakFoot: 3,
      altPositions: [],
    };
    const fastestIconSt = Math.max(
      ...iconList.filter((i) => i.position === 'ST').map((i) => i.stats!.pac),
    );
    expect(fcIdentityFit(fast, known, iconList).fingerprint).toBe(
      93 >= fastestIconSt + 2 ? 'top-pac' : null,
    );
    const p = plan('masked-player-card', 'marhala', 'card-profile', {
      band: 'medium',
      cards: fullDeck,
    })!;
    expect(p).not.toBeNull();
  });

  const batch = (
    familyKey: string,
    mechanicKey: string,
    variantKey: string,
    n = 8,
  ) => {
    const taken = new Set<string>();
    return Array.from({ length: n }, (_, i) =>
      planFcCardItem({
        familyKey,
        mechanicKey,
        variantKey,
        band: 'medium',
        deck: fullDeck,
        seed: `cap:${variantKey}:${i}`,
        taken,
        iconList,
      }),
    ).filter((p): p is FcCardItemPlan => Boolean(p));
  };

  it('gives one star answer at most 3 of 8 times in a batch (REVIEW.md round 3)', () => {
    for (let round = 0; round < 5; round += 1) {
      const plans = batch('card-secrets', 'read-your-opponent', 'hidden-stars');
      expect(plans).toHaveLength(8);
      const counts: Record<string, number> = {};
      for (const p of plans)
        if (p.answer.kind === 'choice')
          counts[p.answer.correct] = (counts[p.answer.correct] ?? 0) + 1;
      for (const n of Object.values(counts)) expect(n).toBeLessThanOrEqual(3);
    }
  });

  it('keeps women to half of a batch in angles 3 and 5 while men remain', () => {
    for (const variantKey of ['hidden-playstyle', 'hidden-position']) {
      const plans = batch('card-secrets', 'read-your-opponent', variantKey);
      expect(plans).toHaveLength(8);
      expect(
        plans.filter((p) => fcGender(p.card) === 'female').length,
      ).toBeLessThanOrEqual(4);
    }
  });

  it('puts on a slider end only a card with an Arabic name no other card shares', () => {
    const lists = fcStatReferenceLists(fullDeck);
    const names = fullDeck.map((c) => c.name.toLowerCase());
    for (const group of Object.values(lists))
      for (const list of Object.values(group!))
        for (const ref of list!) {
          expect(fcArabicName(ref)).toBeTruthy();
          expect(
            names.filter((n) => n === ref.name.toLowerCase()),
          ).toHaveLength(1);
        }
    const [fan] = enrichFcCards(
      [{ ...byId('fc27:214100'), arName: undefined } as FcCardRecord],
      [{ cardId: 'fc27:214100', arNameClean: 'رود خوليت', arNameFan: 'خوليت' }],
    );
    expect(fcArabicName(fan)).toBe('خوليت');
  });

  it('agrees «بينه / بينها» with the first player named, the verb with the card', () => {
    const plans = batch('card-ratings', 'closest', 'between-cards', 30);
    let checked = 0;
    for (const p of plans) {
      if (p.answer.kind !== 'value') continue;
      for (let i = 0; i < 8; i += 1) {
        const prompt = settleFcPrompt(p, '', `pr${i}`).prompt;
        const between = prompt.match(/(بينه|بينها) وبين/);
        if (!between) continue;
        checked += 1;
        expect(between[1]).toBe(
          p.answer.references![0].gender === 'female' ? 'بينها' : 'بينه',
        );
        if (/تحط/.test(prompt))
          expect(prompt).toContain(
            fcGender(p.card) === 'female' ? 'تحطها' : 'تحطه',
          );
      }
    }
    expect(checked).toBeGreaterThan(0);
  });

  it('ranks PlayStyle+ distractors by fit: no Bruiser+ or Enforcer+ for Mbappé', () => {
    const mbappe = byId('fc27:231747');
    const ranked = rankPlayStyleDistractors(
      mbappe,
      'quickstep',
      new Set(mbappe.playStyles.map((s) => s.key)),
    );
    expect(ranked).not.toContain('Bruiser+');
    expect(ranked).not.toContain('Enforcer+');
    expect(ranked.length).toBeGreaterThanOrEqual(3);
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
            deck: fullDeck,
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
    (data ? it : it.skip)(
      'offers Thierry Henry by more than «Henry» alone',
      () => {
        const henry = enriched.find((c) => c.cardId === 'fc27:1625')!;
        expect(henry.fullName).toBe('Thierry Henry');
        const latin = enriched.map(
          (c) => ({ ...c, arName: undefined }) as FcCardRecord,
        );
        const rico = {
          ...latin.find((c) => c.cardId === 'fc27:239085')!,
          cardId: 'fc27:999998',
          name: 'Henry',
        } as FcCardRecord;
        // Rico Henry is a card too: «Henry» alone names neither
        // (OWNER_ANSWERS.md §1.2).
        expect(
          identityChoices(
            latin.find((c) => c.cardId === 'fc27:1625')!,
            [...latin, rico],
            'hard',
          )?.correct,
        ).toBe('Thierry Henry');
      },
    );
    (data ? it : it.skip)(
      'never offers a PlayStyle the card owns, plus or not',
      () => {
        const plans = Array.from({ length: 60 }, (_, i) =>
          plan('card-secrets', 'read-your-opponent', 'hidden-playstyle', {
            seed: `e${i}`,
            cards: enrichFcCards(fullDeck, data!.cards),
          }),
        ).filter((p): p is FcCardItemPlan => Boolean(p));
        // Household cards with one PS+ and recorded ordinary PlayStyles:
        // the first set only, until Data records the Golds' ordinary ones.
        expect(new Set(plans.map((p) => p.cardId)).size).toBeGreaterThanOrEqual(
          8,
        );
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
    const wide = enrichFcCards(fcQuestionDeck([...all, ...golds]), meta);
    const name = (n: string) =>
      wide.find((card) => (card.fullName ?? card.name).includes(n))!;

    (golds.length ? it : it.skip)(
      'gives Reiten no fingerprint for being the slowest known LB',
      () => {
        const reiten = wide.find((c) => c.cardId === 'fc27:227323')!;
        const fit = fcIdentityFit(reiten, fcComparisonDeck(wide));
        expect(fit.fingerprint).not.toBe('bottom-pac');
        expect(
          fit.fingerprint === null ||
            /^(top-|five-five|plays-everywhere)/.test(fit.fingerprint),
        ).toBe(true);
      },
    );

    (golds.length ? it : it.skip)('adds the Golds, and no goalkeeper', () => {
      expect(wide).toHaveLength(69 + 157);
      expect(wide.some((card) => card.position === 'GK')).toBe(false);
    });

    (golds.length ? it : it.skip)(
      'never asks a card whose flag, club, position and rating another card shares',
      () => {
        // OWNER_ANSWERS.md §1.6: the four collision pairs are never asked.
        const pairs = [
          ['fc27:275276', 'fc27:190048'], // Prinz / Müller
          ['fc27:167135', 'fc27:5003'], // Carlos Alberto / Cafu
          [name('Bogle').cardId, name('Justin').cardId],
          ['fc27:241667', 'fc27:251854'], // Bonmatí / Pedri
        ];
        const byWide = (id: string) => wide.find((c) => c.cardId === id)!;
        for (const pair of pairs)
          for (const id of pair)
            expect(walkoutIsUnique(byWide(id), wide)).toBe(false);
        const plans = Array.from({ length: 80 }, (_, i) =>
          plan('masked-player-card', 'bomb', 'walkout', {
            seed: `w${i}`,
            cards: wide,
          }),
        ).filter((p): p is FcCardItemPlan => Boolean(p));
        expect(new Set(plans.map((p) => p.cardId)).size).toBeGreaterThan(30);
        const banned = new Set(pairs.flat());
        for (const p of plans) expect(banned.has(p.cardId)).toBe(false);
        for (const p of plans) {
          expect(p.card.rarity).toBe('gold-rare');
          expect(isRecognisable(p.card)).toBe(true);
          expect(walkoutIsUnique(p.card, wide)).toBe(true);
          expect(p.hide).toEqual([...FC_MASK_SETS.walkout]);
          const fixed =
            fcGender(p.card) === 'female'
              ? 'مين هذي اللاعبة؟'
              : 'مين هذا اللاعب؟';
          expect(p.fixedPrompt).toBe(fixed);
          expect(settleFcPrompt(p, 'مين هالنجم؟', 'x')).toMatchObject({
            prompt: fixed,
            source: 'template',
          });
        }
      },
    );
  });
});

describe('FC wording (fifa/WORDING.md, owner 2026-12-06)', () => {
  it('no template tells the player what was taken off the card', () => {
    const all = [
      ...Object.values(FC_ANGLE_TEMPLATES),
      ...Object.values(FC_ANGLE_TEMPLATES_FEMALE),
    ].flat();
    for (const template of all)
      expect(template).not.toMatch(
        /شالو|انشال|مخفي|فاضي|(?:بدون|بلا)\s+(?:ال)?(?:اسم|وجه)/,
      );
    expect(FC_ANGLE_TEMPLATES['card-profile']).toContain(
      'أرقامه قدامك… مين هو؟',
    );
    expect(FC_ANGLE_TEMPLATES_FEMALE['card-profile']).toContain(
      'أرقامها قدامك… مين هي؟',
    );
    expect(FC_ANGLE_TEMPLATES_FEMALE['hidden-playstyle']).toContain(
      'من أرقامها، وش تتوقع الـPlayStyle+ حقها؟',
    );
  });
});
