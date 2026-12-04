import { readFileSync } from 'fs';
import { resolve } from 'path';
import { ConfigService } from '@nestjs/config';
import { DeterministicScreenService } from './deterministic-screen.service';
import {
  GenerationPlannerService,
  retrievedInGamePictureInstruction,
} from './generation-planner.service';
import {
  mediaIntentOf,
  pictureSubjectOf,
  unpicturableKindOf,
} from '../domain/candidate-media-intent';
import {
  parsePictureSubject,
  resolveCanonicalFamilies,
} from '../domain/canonical-families';
import { CatalogPictureSubject } from '../domain/canonical-family.types';
import { BOMB_SLUG } from '../../world-content/domain/world-content.constants';

/**
 * Staging job 6b12f977a5c86bd1e5052ac3 (call-of-duty, bomb, 20): 8 of 20 items
 * were perks — four Perk-a-Colas, three multiplayer perks, and Tactical
 * Insertion called a perk — and none got a picture. The general rule "choose a
 * subject the game shows without its name" was in the prompt, but two of the
 * Scope's families name perks in their own direction, and a perk icon is only
 * a 64-140px wiki thumbnail under the 400px floor. The Scope now says which
 * kinds never work; the prompt says so over the family's wording, and the
 * screen refuses what still gets through before any picture is paid for.
 */
const ROOT = resolve(__dirname, '../../../../..');
const COD =
  'ai/.opencode/skills/worlds/video-games/scopes/call-of-duty/KNOWLEDGE.md';

const PERK_BAR = {
  kind: 'perk',
  terms: ['perk', 'perk-a-cola', 'بيرك'],
  reason: 'every picture of one prints its name.',
  instead: 'a weapon or a map.',
};

describe('a kind of in-game subject with no usable picture', () => {
  describe('the Scope declares it', () => {
    const block = (pictureSubject: unknown) =>
      [
        '```akwaan-families',
        JSON.stringify({
          version: 1,
          pictureSubject,
          families: [
            {
              familyKey: 'items',
              name: 'Items',
              description: 'Items',
              playerSolve: 'Items',
              modality: 'image',
              mechanicFit: { bomb: 'EXCELLENT' },
              answerModes: ['match'],
              status: 'active',
              evidenceType: 'image',
              imageAcquisition: 'retrieve',
            },
          ],
        }),
        '```',
      ].join('\n');
    const resolveWith = (pictureSubject: unknown) =>
      resolveCanonicalFamilies(
        [{ slot: 'knowledge', source: 'K.md', text: block(pictureSubject) }],
        { worldKey: 'video-games', scopeKey: 'example' },
        { skipParityCheck: true },
      );

    it('is read onto the catalog, outside the families digest', () => {
      const plain = resolveWith({ realm: 'in-game', title: 'Example' });
      const barred = resolveWith({
        realm: 'in-game',
        title: 'Example',
        unpicturable: [PERK_BAR],
      });
      expect(barred.pictureSubject?.unpicturable).toEqual([PERK_BAR]);
      expect(barred.digest).toBe(plain.digest);
    });

    it('refuses a bar it could not match or explain', () => {
      for (const unpicturable of [
        [],
        'perk',
        [{ kind: 'perk', terms: [], reason: 'r' }],
        [{ kind: 'perk', terms: ['perk'] }],
        [{ terms: ['perk'], reason: 'r' }],
      ]) {
        expect(() =>
          resolveWith({ realm: 'in-game', title: 'Example', unpicturable }),
        ).toThrow('INVALID_PICTURE_SUBJECT');
      }
    });

    it('is declared for Call of Duty perks, in English and Arabic', () => {
      const subject = parsePictureSubject(
        readFileSync(resolve(ROOT, COD), 'utf8'),
        COD,
      );
      const perk = subject?.unpicturable?.find((bar) => bar.kind === 'perk');
      expect(perk?.terms).toEqual(
        expect.arrayContaining(['perk', 'perk-a-cola', 'بيرك']),
      );
      expect(perk?.instead).toMatch(/power-up/);
    });
  });

  describe('the prompt', () => {
    const subject: CatalogPictureSubject = {
      realm: 'in-game',
      title: 'Call of Duty',
      unpicturable: [PERK_BAR],
    };

    it('bars the kind over the family direction, with the reason and what to choose instead', () => {
      const text = retrievedInGamePictureInstruction(subject);
      expect(text).toContain(
        "NEVER choose a perk as the subject of a picture slot in Call of Duty, even where the slot's family direction mentions one: every picture of one prints its name. Choose instead: a weapon or a map.",
      );
      expect(
        retrievedInGamePictureInstruction({ ...subject, unpicturable: [] }),
      ).not.toContain('NEVER choose');
    });

    it('asks for the year of a reused title and a claim that names the kind and the game', () => {
      const text = retrievedInGamePictureInstruction(subject);
      expect(text).toContain('"<in-game name>, <game title> (<year>)"');
      expect(text).toContain(
        '"<answer> is a <perk | killstreak | weapon | equipment | map | …> in <exact game title>"',
      );
    });

    it('reaches the formatted plan', () => {
      const planner = new GenerationPlannerService();
      const plan = planner.plan({
        worldKey: 'video-games',
        scopeKey: 'call-of-duty',
        mechanicKey: BOMB_SLUG,
        count: 1,
        catalog: {
          version: 1,
          worldKey: 'video-games',
          scopeKey: 'call-of-duty',
          digest: 'd',
          structuredSources: ['K.md'],
          families: [
            {
              familyKey: 'zombies-lab',
              name: 'مختبر الزومبي',
              description: 'صورة Perk أو Power-Up',
              playerSolve: 'صورة Perk أو Power-Up',
              modality: 'image',
              mechanicFit: { bomb: 'EXCELLENT' },
              answerModes: ['match'],
              status: 'active',
              evidenceType: 'image',
              imageAcquisition: 'retrieve',
              source: 'K.md',
            },
          ],
        } as never,
      });
      expect(
        planner.formatPlanForPrompt(plan, { pictureSubject: subject }),
      ).toContain('NEVER choose a perk');
    });
  });

  describe('the stored intent and the screen', () => {
    const intent = (subject: string, subjectAr = '') => ({
      mediaIntent: {
        slotKey: 'item-image',
        subject,
        ...(subjectAr ? { subjectAr } : {}),
        kind: 'other',
        mustNotShow: ['the name on the icon'],
        altText: 'أيقونة من داخل اللعبة',
        pictureSubject: {
          realm: 'in-game',
          title: 'Call of Duty',
          unpicturable: [{ kind: 'perk', terms: PERK_BAR.terms }],
        },
      },
    });

    it('keeps the bar on the intent it reads back', () => {
      expect(pictureSubjectOf(intent('x').mediaIntent.pictureSubject)).toEqual({
        realm: 'in-game',
        title: 'Call of Duty',
        unpicturable: [{ kind: 'perk', terms: PERK_BAR.terms }],
      });
    });

    it.each([
      // The eight subjects of the job, as the generator wrote them.
      ['Stamin-Up perk, Call of Duty: Black Ops Zombies', ''],
      ['Speed Cola perk, Call of Duty: World at War Zombies', ''],
      ['Hardline perk, Call of Duty: Modern Warfare 2', ''],
      ['Tactical Insertion perk, Call of Duty: Black Ops', ''],
      ['Juggernog Perk-a-Cola, Call of Duty: Black Ops', ''],
      ['Juggernog, Call of Duty: Black Ops', 'وش اسم هذا البيرك؟'],
      ['Mule Kick, Call of Duty: Black Ops', 'وش هذي البيركات؟'],
    ])('finds the barred kind in %s %s', (subject, prompt) => {
      expect(
        unpicturableKindOf(
          mediaIntentOf(intent(subject), 'item-image'),
          prompt,
        ),
      ).toBe('perk');
    });

    it.each([
      'Ray Gun, Call of Duty: World at War',
      'Superkick, Call of Duty: Black Ops',
      'Perkins Lab, Call of Duty: Black Ops',
      'Max Ammo power-up, Call of Duty: Black Ops Zombies',
    ])('leaves %s alone', (subject) => {
      expect(
        unpicturableKindOf(
          mediaIntentOf(intent(subject), 'item-image'),
          'وش اسم هذا السلاح؟',
        ),
      ).toBeUndefined();
    });

    const screen = (subject: string, prompt: string) => {
      const service = new DeterministicScreenService({
        get: () => undefined,
      } as unknown as ConfigService);
      service.beginBatch();
      return service
        .screen(
          {
            prompt: { ar: prompt },
            answerPayload: { mode: 'match', acceptedAnswers: ['Speed Cola'] },
          },
          intent(subject),
          { mechanicKey: BOMB_SLUG },
        )
        .findings.filter((finding) => finding.severity === 'blocking')
        .map((finding) => finding.code);
    };

    it('refuses a picture slot about a perk before any picture is paid for', () => {
      expect(
        screen(
          'Speed Cola perk, Call of Duty: World at War Zombies',
          'وش اسم هذا المشروب في طور الزومبي لعبة World at War؟',
        ),
      ).toContain('IN_GAME_PICTURE_SUBJECT_UNPICTURABLE');
    });

    it('passes a weapon in the same Scope', () => {
      expect(
        screen(
          'Ray Gun, Call of Duty: World at War',
          'وش اسم هذا السلاح في طور الزومبي لعبة World at War؟',
        ),
      ).not.toContain('IN_GAME_PICTURE_SUBJECT_UNPICTURABLE');
    });
  });
});
