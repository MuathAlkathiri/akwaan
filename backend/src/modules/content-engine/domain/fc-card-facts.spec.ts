import { verifyFcCardClaims } from './fc-card-facts';

/**
 * Production job 6b155c22… (2026-12-06): twenty FC27 card questions, every
 * card correct, six blocked as CONTRADICTED and nine UNSUPPORTED because the
 * web check read the players' current pages (an 85 Gold beside an 88
 * upgrade, «Common» for «Rare») and looked for nation/club numbers no page
 * prints. The stored card is the evidence.
 */
const neves = {
  cardId: 'fc27:224293',
  name: 'Rúben Neves',
  source: 'https://www.fut.gg/players/224293-ruben-neves/27-224293/',
  readAt: '2026-12-04',
};
const mateo = {
  cardId: 'fc27:245697',
  name: 'Clara Mateo',
  source: 'https://www.fut.gg/players/245697-clara-mateo/27-245697/',
  readAt: '2026-12-04',
};
const records = new Map([
  [neves.cardId, neves],
  [mateo.cardId, mateo],
]);
const walkout = `fc27:224293 is the FC27 Gold Rare card of Rúben Neves: CDM 85, nation 38, club 605, league 350 — ${neves.source} (read 2026-12-04)`;

describe('verifyFcCardClaims', () => {
  it('supports a claim written from a stored card, citing its source', () => {
    const result = verifyFcCardClaims({ claims: [walkout], records });
    expect(result).toMatchObject({
      state: 'SUPPORTED',
      automaticAdvance: true,
      claims: [
        {
          state: 'SUPPORTED',
          reason: 'FC_CARD_SET_RECORD',
          attempts: 0,
          evidence: [
            {
              url: neves.source,
              relation: 'supports',
              retrievedAt: '2026-12-04',
            },
          ],
        },
      ],
    });
  });

  it('needs every card a claim names (between-cards names three)', () => {
    const both = `fc27:224293 (Rúben Neves) has PAC 60 — ${neves.source} (read 2026-12-04); fc27:245697 (Clara Mateo) has PAC 85 — ${mateo.source}`;
    expect(
      verifyFcCardClaims({ claims: [both], records })?.claims[0],
    ).toMatchObject({
      state: 'SUPPORTED',
      evidence: [{ url: neves.source }, { url: mateo.source }],
    });
    const gone = `fc27:999999 (Nobody) has PAC 60 — https://www.fut.gg/players/999999/`;
    expect(
      verifyFcCardClaims({ claims: [walkout, gone], records }),
    ).toMatchObject({
      state: 'UNRESOLVED',
      automaticAdvance: false,
      claims: [
        { state: 'SUPPORTED' },
        { state: 'UNRESOLVED', reason: 'FC_CARD_NOT_IN_SET' },
      ],
    });
  });

  it('leaves a claim citing another page for a person', () => {
    const other =
      'fc27:224293 is the FC27 Gold Rare card of Rúben Neves — https://futmind.com/players/224293';
    expect(verifyFcCardClaims({ claims: [other], records })).toMatchObject({
      state: 'UNRESOLVED',
      claims: [{ reason: 'FC_CARD_SOURCE_DIFFERS' }],
    });
  });

  it('hands back to the web check when a claim names no card', () => {
    expect(verifyFcCardClaims({ claims: [], records })).toBeNull();
    expect(
      verifyFcCardClaims({
        claims: [walkout, 'Neves plays for Al Hilal'],
        records,
      }),
    ).toBeNull();
  });
});
