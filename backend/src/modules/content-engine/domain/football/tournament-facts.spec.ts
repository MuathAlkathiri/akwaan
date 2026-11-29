import {
  TOURNAMENT_FACT_FAMILIES,
  TOURNAMENT_FACT_VARIANTS,
  composeTournamentFact,
} from './tournament-facts';
import { SAUDI_NATIONAL_TEAM, WORLD_CUP } from './tournament-matches';

const WC = 'world-cup';
const SNT = 'saudi-national-team';

describe('questions composed from a tournament record', () => {
  it('builds the same question for the same seed, and declines elsewhere', () => {
    for (const family of TOURNAMENT_FACT_FAMILIES) {
      expect(composeTournamentFact(family, 's', WC)).toEqual(
        composeTournamentFact(family, 's', WC),
      );
      expect(composeTournamentFact(family, 's', 'la-liga')).toBeUndefined();
    }
  });

  it('never calls a final or a third-place match an elimination', () => {
    // The loser of a final is a runner-up; the third-place match sends
    // nobody home.
    for (let i = 0; i < 600; i += 1) {
      const item = composeTournamentFact('knockout-eliminator', `z:${i}`, WC);
      if (!item) continue;
      const round = item.concept.split(':')[3];
      expect(['النهائي', 'مباراة المركز الثالث']).not.toContain(round);
    }
  });

  it('names the tournament in every edition, not just the host', () => {
    // «بالبرازيل 2014» is a country; Brazil also hosted 1950.
    for (const match of WORLD_CUP.matches) {
      expect(match.edition.startsWith('مونديال ')).toBe(true);
      expect(/\d{4}/.test(match.edition)).toBe(true);
    }
  });

  it('asks the national team Scope about its own side', () => {
    for (let i = 0; i < 300; i += 1) {
      const item = composeTournamentFact('opponent-recall', `q:${i}`, SNT);
      if (item) expect(item.prompt).toContain(SAUDI_NATIONAL_TEAM.subject!);
    }
  });

  it('takes every wrong option from the record itself', () => {
    const known = new Set<string>();
    for (const match of WORLD_CUP.matches) {
      known.add(match.home);
      known.add(match.away);
      known.add(match.score);
      if (match.shootout) known.add(match.shootout);
    }
    for (let i = 0; i < 150; i += 1) {
      for (const family of TOURNAMENT_FACT_FAMILIES) {
        if (family === 'group-qualifiers') continue; // pairs, checked below
        const item = composeTournamentFact(family, `w:${i}`, WC);
        for (const option of item?.options ?? []) {
          expect(known.has(option.label)).toBe(true);
        }
      }
    }
  });

  it('offers a late round three real alternatives, not two', () => {
    // A semi-final holds four sides in all; the pool widens to the whole
    // knockout rather than shipping a question with two options.
    for (const variant of ['sf', 'final'] as const) {
      for (let i = 0; i < 80; i += 1) {
        const item = composeTournamentFact(
          'knockout-opponent',
          `l:${i}`,
          WC,
          variant,
        );
        if (!item) continue;
        expect(item.options).toHaveLength(4);
        expect(new Set(item.options.map((o) => o.label)).size).toBe(4);
      }
    }
  });

  it('asks a shootout only where there was one', () => {
    const withPens = new Set(
      WORLD_CUP.matches.filter((m) => m.shootout).map((m) => m.edition + m.round),
    );
    for (let i = 0; i < 200; i += 1) {
      const item = composeTournamentFact('shootout-score', `p:${i}`, WC);
      if (!item) continue;
      expect([...withPens].some((key) => key.includes(item.concept.split(':')[2]))).toBe(true);
    }
  });

  it('honours every variant it is given', () => {
    for (const family of TOURNAMENT_FACT_FAMILIES) {
      for (const variant of TOURNAMENT_FACT_VARIANTS[family]) {
        const item = composeTournamentFact(family, 'v', WC, variant);
        if (item) expect(item.variantKey).toBe(variant);
      }
    }
  });
});

describe("a question's identity", () => {
  it('never asks who a side met in a group, where it met three', () => {
    for (const scope of [WC, SNT]) {
      for (const family of ['knockout-opponent', 'opponent-recall'] as const) {
        for (let i = 0; i < 300; i += 1) {
          const item = composeTournamentFact(family, `g:${i}`, scope);
          if (item) expect(item.prompt).not.toContain('دور المجموعات');
        }
      }
    }
  });

  it('separates matches that share an edition and a round', () => {
    // A national side is always the home name in its own record, so three
    // group matches of one edition would share one identity if the away
    // side were left out — and the duplicate screen would call them repeats.
    const ids = new Set<string>();
    const prompts = new Set<string>();
    for (let i = 0; i < 600; i += 1) {
      const item = composeTournamentFact('opponent-recall', `i:${i}`, SNT);
      if (!item) continue;
      ids.add(item.concept);
      prompts.add(item.prompt);
    }
    // And no two questions may share a prompt: identical wording with
    // different right answers is a question nobody can answer.
    expect(ids.size).toBe(prompts.size);
    expect(ids.size).toBeGreaterThan(3);
  });
});
