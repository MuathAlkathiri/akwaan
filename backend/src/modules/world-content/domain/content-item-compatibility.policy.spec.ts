import { ContentItemCompatibilityPolicy } from './content-item-compatibility.policy';
import {
  ChallengeAnswerMode,
  ChallengeFamily,
  ContentItemStatus,
  ContentMediaType,
  MOVING_XO_SLUG,
  RAKKIBHA_SLUG,
  VoteConsensusRule,
} from './world-content.constants';
import {
  challengeType,
  contentItem,
  multipleChoicePayload,
  scope,
} from './world-content.fixtures';
import {
  ChallengeTypeView,
  ContentItemView,
  ScopeView,
} from './world-content.types';

describe('ContentItemCompatibilityPolicy (roadmap 12-15)', () => {
  const policy = new ContentItemCompatibilityPolicy();

  const typeMap = (...types: ChallengeTypeView[]) =>
    new Map(types.map((type) => [type.id, type]));

  const evaluate = (
    overrides: Partial<Parameters<typeof policy.evaluate>[0]> = {},
  ) =>
    policy.evaluate({
      item: contentItem(),
      scope: scope(),
      challengeTypes: typeMap(
        challengeType({ id: 'challenge-ryo', slug: 'read-your-opponent' }),
      ),
      ...overrides,
    });

  const codes = (overrides = {}) =>
    evaluate(overrides).blockers.map((problem) => problem.code);

  it('accepts a multiple-choice item played through an RYO challenge', () => {
    // Roadmap 6.1: RYO wraps a multiple-choice prompt, so the item is reusable
    // as-is rather than needing a separate RYO-shaped copy.
    expect(evaluate().blockers).toEqual([]);
  });

  it('requires the item to belong to an existing Scope', () => {
    expect(codes({ scope: undefined })).toContain('CONTENT_SCOPE_MISSING');
  });

  it('requires the denormalized World to match the Scope World', () => {
    expect(codes({ item: contentItem({ worldId: 'world-anime' }) })).toContain(
      'CONTENT_WORLD_SCOPE_MISMATCH',
    );
  });

  it('rejects a compatible challenge type that does not exist', () => {
    expect(
      codes({
        item: contentItem({ compatibleChallengeTypeIds: ['challenge-ghost'] }),
      }),
    ).toContain('COMPATIBLE_CHALLENGE_TYPE_MISSING');
  });

  it('cannot be made ready with no compatible challenge type', () => {
    expect(
      codes({ item: contentItem({ compatibleChallengeTypeIds: [] }) }),
    ).toContain('CONTENT_WITHOUT_COMPATIBLE_CHALLENGE_TYPE');
  });

  it('rejects a challenge type the Scope excludes', () => {
    expect(
      codes({
        scope: scope({ excludedChallengeTypeIds: ['challenge-ryo'] }),
      }),
    ).toContain('CHALLENGE_TYPE_EXCLUDED_BY_SCOPE');
  });

  it('rejects a payload mode the challenge cannot resolve', () => {
    expect(
      codes({
        challengeTypes: typeMap(
          challengeType({
            id: 'challenge-ryo',
            family: ChallengeFamily.RELATIONAL,
            answerMode: ChallengeAnswerMode.VOTE,
          }),
        ),
      }),
    ).toContain('ANSWER_PAYLOAD_INCOMPATIBLE_WITH_CHALLENGE');
  });

  it('rejects an unknown answer payload discriminator', () => {
    expect(
      codes({
        item: contentItem({
          answerPayload: { mode: 'freetext' } as never,
        }),
      }),
    ).toContain('UNKNOWN_ANSWER_PAYLOAD_MODE');
  });

  it('requires the correct option to exist in the option list', () => {
    expect(
      codes({
        item: contentItem({
          answerPayload: multipleChoicePayload({ correctOptionId: 'spain' }),
        }),
      }),
    ).toContain('CORRECT_OPTION_NOT_IN_OPTIONS');
  });

  it('requires at least two multiple-choice options', () => {
    expect(
      codes({
        item: contentItem({
          answerPayload: multipleChoicePayload({
            options: [{ id: 'france', label: { ar: 'فرنسا' } }],
          }),
        }),
      }),
    ).toContain('ANSWER_OPTIONS_REQUIRED');
  });

  it('currently accepts five RYO multiple-choice options at the canonical policy layer', () => {
    // Characterization only: deterministic screening and the generator schema
    // reject five options, but the current ContentItem policy owns only the
    // lower bound and correct-option integrity. This test must not become a
    // new maximum until the product decision is made.
    const options = ['a', 'b', 'c', 'd', 'e'].map((id) => ({
      id,
      label: { ar: `خيار ${id}` },
    }));
    expect(
      codes({
        item: contentItem({
          answerPayload: multipleChoicePayload({
            options,
            correctOptionId: 'a',
          }),
        }),
      }),
    ).not.toContain('ANSWER_OPTIONS_TOO_MANY');
  });

  it('requires accepted answers for match mode', () => {
    expect(
      codes({
        item: contentItem({
          answerPayload: {
            mode: ChallengeAnswerMode.MATCH,
            acceptedAnswers: [],
          },
        }),
        challengeTypes: typeMap(
          challengeType({
            id: 'challenge-ryo',
            family: ChallengeFamily.COOP,
            answerMode: ChallengeAnswerMode.MATCH,
          }),
        ),
      }),
    ).toContain('ACCEPTED_ANSWERS_REQUIRED');
  });

  it('refuses key words the accepted answer does not hold', () => {
    const found = (keyWords?: string[]) =>
      codes({
        item: contentItem({
          answerPayload: {
            mode: ChallengeAnswerMode.MATCH,
            acceptedAnswers: ['القرد في عين أمه غزال'],
            keyWords,
          },
        }),
        challengeTypes: typeMap(
          challengeType({
            id: 'challenge-ryo',
            family: ChallengeFamily.COOP,
            answerMode: ChallengeAnswerMode.MATCH,
          }),
        ),
      });
    expect(found()).not.toContain('KEY_WORDS_INVALID');
    expect(found(['قرد', 'غزال'])).not.toContain('KEY_WORDS_INVALID');
    expect(found(['قرد', 'فار'])).toContain('KEY_WORDS_INVALID');
    expect(found(['قرد'])).toContain('KEY_WORDS_INVALID');
  });

  it('enforces five ordered weighted clues for One Clue content', () => {
    const oneClue = challengeType({
      id: 'challenge-ryo',
      slug: 'one-clue',
      family: ChallengeFamily.COOP,
      answerMode: ChallengeAnswerMode.ONE_CLUE,
    });
    const item = contentItem({
      answerPayload: {
        mode: ChallengeAnswerMode.MATCH,
        acceptedAnswers: ['الهلال'],
      },
      mechanicPayload: {
        clues: [5, 4, 3, 2, 1].map((value, index) => ({
          order: index + 1,
          value,
          text: { ar: `دليل ${index + 1}` },
        })),
      },
    });
    expect(
      evaluate({ item, challengeTypes: typeMap(oneClue) }).blockers,
    ).toEqual([]);
    expect(
      codes({
        item: contentItem({
          ...item,
          mechanicPayload: { clues: [] },
        }),
        challengeTypes: typeMap(oneClue),
      }),
    ).toContain('ONE_CLUE_STRUCTURE_INVALID');

    for (const clues of [
      [5, 4, 3, 2],
      [6, 5, 4, 3, 2, 1],
      [4, 5, 3, 2, 1],
    ]) {
      expect(
        codes({
          item: contentItem({
            ...item,
            mechanicPayload: {
              clues: clues.map((value, index) => ({
                order: index + 1,
                value,
                text: { ar: `دليل ${index + 1}` },
              })),
            },
          }),
          challengeTypes: typeMap(oneClue),
        }),
      ).toContain('ONE_CLUE_STRUCTURE_INVALID');
    }
  });

  it('enforces five ordered clues with playable text or media for القطها', () => {
    const laqatha = challengeType({
      id: 'challenge-ryo',
      slug: 'laqatha',
      family: ChallengeFamily.SIGNATURE,
      answerMode: ChallengeAnswerMode.LAQATHA,
    });
    const validItem = contentItem({
      answerPayload: {
        mode: ChallengeAnswerMode.MATCH,
        acceptedAnswers: ['الأسد الملك'],
      },
      mechanicPayload: {
        clues: [
          { order: 1, value: 5, text: { ar: 'دليل صعب' } },
          {
            order: 2,
            value: 4,
            media: {
              type: ContentMediaType.IMAGE,
              assets: [{ url: 'https://cdn/clue2.webp' }],
            },
          },
          {
            order: 3,
            value: 3,
            media: {
              type: ContentMediaType.AUDIO,
              assets: [{ url: 'https://cdn/clue3.mp3' }],
            },
          },
          { order: 4, value: 2, text: { ar: 'دليل أسهل' } },
          { order: 5, value: 1, text: { ar: 'الدليل الأسهل' } },
        ],
      },
    });
    expect(
      evaluate({ item: validItem, challengeTypes: typeMap(laqatha) }).blockers,
    ).toEqual([]);

    // Fewer than five, more than five, and out-of-order all fail structurally.
    for (const clues of [
      [5, 4, 3, 2],
      [5, 4, 3, 2, 1, 1],
      [4, 5, 3, 2, 1],
    ]) {
      expect(
        codes({
          item: contentItem({
            ...validItem,
            mechanicPayload: {
              clues: clues.map((value, index) => ({
                order: index + 1,
                value,
                text: { ar: `دليل ${index + 1}` },
              })),
            },
          }),
          challengeTypes: typeMap(laqatha),
        }),
      ).toContain('LAQATHA_STRUCTURE_INVALID');
    }

    // A clue with neither text nor media is not playable.
    expect(
      codes({
        item: contentItem({
          ...validItem,
          mechanicPayload: {
            clues: [5, 4, 3, 2, 1].map((value, index) => ({
              order: index + 1,
              value,
              ...(index === 2 ? {} : { text: { ar: `دليل ${index + 1}` } }),
            })),
          },
        }),
        challengeTypes: typeMap(laqatha),
      }),
    ).toContain('LAQATHA_STRUCTURE_INVALID');

    // A malformed media asset (missing url) rides the canonical media check.
    expect(
      codes({
        item: contentItem({
          ...validItem,
          mechanicPayload: {
            clues: [5, 4, 3, 2, 1].map((value, index) => ({
              order: index + 1,
              value,
              ...(index === 1
                ? {
                    media: {
                      type: ContentMediaType.IMAGE,
                      assets: [{ url: '' }],
                    },
                  }
                : { text: { ar: `دليل ${index + 1}` } }),
            })),
          },
        }),
        challengeTypes: typeMap(laqatha),
      }),
    ).toContain('CONTENT_MEDIA_ASSET_URL_REQUIRED');
  });

  it('does not cross-match One Clue and ركّبها content patterns', () => {
    const oneClue = challengeType({
      id: 'one-clue',
      slug: 'one-clue',
      family: ChallengeFamily.COOP,
      answerMode: ChallengeAnswerMode.ONE_CLUE,
    });
    const rakkibha = challengeType({
      id: 'rakkibha',
      slug: 'rakkibha',
      family: ChallengeFamily.COOP,
      answerMode: ChallengeAnswerMode.RAKKIBHA,
    });
    const oneClueItem = contentItem({
      compatibleChallengeTypeIds: ['one-clue', 'rakkibha'],
      answerPayload: {
        mode: ChallengeAnswerMode.MATCH,
        acceptedAnswers: ['الهلال'],
      },
      mechanicPayload: {
        clues: [5, 4, 3, 2, 1].map((value, index) => ({
          order: index + 1,
          value,
          text: { ar: `دليل ${index + 1}` },
        })),
      },
    });
    expect(
      codes({
        item: oneClueItem,
        challengeTypes: typeMap(oneClue, rakkibha),
      }),
    ).toContain('RAKKIBHA_STRUCTURE_REQUIRED');

    expect(
      codes({
        item: contentItem({
          compatibleChallengeTypeIds: ['one-clue'],
          answerPayload: {
            mode: ChallengeAnswerMode.MATCH,
            acceptedAnswers: ['الهلال'],
          },
          mechanicPayload: { variant: 'visual-assembly' },
        }),
        challengeTypes: typeMap(oneClue),
      }),
    ).toContain('ONE_CLUE_STRUCTURE_INVALID');
  });

  it('detects accepted answers that collapse to the same normalized value', () => {
    // Uses the one shared Arabic normalizer, so tashkeel and alef variants are
    // recognised as the same answer (roadmap 6.5).
    expect(
      codes({
        item: contentItem({
          answerPayload: {
            mode: ChallengeAnswerMode.MATCH,
            acceptedAnswers: ['الأهلي', 'الاهلي'],
          },
        }),
        challengeTypes: typeMap(
          challengeType({
            id: 'challenge-ryo',
            family: ChallengeFamily.COOP,
            answerMode: ChallengeAnswerMode.MATCH,
          }),
        ),
      }),
    ).toContain('DUPLICATE_ACCEPTED_ANSWER');
  });

  it('validates closest-mode numbers and tolerance', () => {
    const coopClosest = challengeType({
      id: 'challenge-ryo',
      family: ChallengeFamily.COOP,
      answerMode: ChallengeAnswerMode.CLOSEST,
    });
    expect(
      codes({
        item: contentItem({
          answerPayload: {
            mode: ChallengeAnswerMode.CLOSEST,
            correctValue: Number.NaN,
            acceptedTolerance: -1,
          },
        }),
        challengeTypes: typeMap(coopClosest),
      }),
    ).toEqual(
      expect.arrayContaining([
        'NUMERIC_ANSWER_REQUIRED',
        'INVALID_ANSWER_TOLERANCE',
      ]),
    );
    expect(
      codes({
        item: contentItem({
          answerPayload: {
            mode: ChallengeAnswerMode.CLOSEST,
            correctValue: 12,
            acceptedTolerance: 2,
          },
        }),
        challengeTypes: typeMap(coopClosest),
      }),
    ).toEqual([]);
  });

  describe('the مين أقرب interaction mode a new item must choose', () => {
    const closest = challengeType({
      id: 'closest',
      family: ChallengeFamily.COOP,
      answerMode: ChallengeAnswerMode.CLOSEST,
    });
    const ryo = challengeType({
      id: 'challenge-ryo',
      slug: 'read-your-opponent',
      answerMode: ChallengeAnswerMode.RYO,
    });
    const numericItem = (overrides: Record<string, unknown> = {}) =>
      contentItem({
        compatibleChallengeTypeIds: ['closest'],
        answerPayload: {
          mode: ChallengeAnswerMode.CLOSEST,
          correctValue: 50,
        } as const,
        ...overrides,
      });
    const range = {
      closestSlider: { mode: 'numeric-range', min: 0, max: 100, step: 5 },
    };
    const anchors = {
      closestSlider: {
        mode: 'between-anchors',
        min: 0,
        max: 100,
        leftAnchor: 'قريب',
        rightAnchor: 'بعيد',
      },
    };

    it('refuses a new item that never chose one', () => {
      expect(
        codes({
          item: numericItem(),
          challengeTypes: typeMap(closest),
          authoring: { isNewItem: true },
        }),
      ).toContain('CLOSEST_SLIDER_MODE_REQUIRED');
    });

    it('accepts a new item that chose either mode', () => {
      for (const slider of [range, anchors]) {
        expect(
          codes({
            item: numericItem({ mechanicPayload: slider }),
            challengeTypes: typeMap(closest),
            authoring: { isNewItem: true },
          }),
        ).toEqual([]);
      }
    });

    describe('colour-hue («تذكّر اللون»)', () => {
      const picture = {
        type: ContentMediaType.IMAGE,
        assets: [{ url: 'https://cdn/shirt.webp' }],
      };
      const colourItem = (
        slider: Record<string, unknown> = {},
        overrides: Record<string, unknown> = {},
      ) =>
        contentItem({
          compatibleChallengeTypeIds: ['closest'],
          answerPayload: {
            mode: ChallengeAnswerMode.CLOSEST,
            correctValue: 210,
          } as const,
          media: picture,
          mechanicPayload: {
            closestSlider: { mode: 'colour-hue', min: 0, max: 360, ...slider },
          },
          ...overrides,
        });
      const colourCodes = (item: ReturnType<typeof colourItem>) =>
        codes({
          item,
          challengeTypes: typeMap(closest),
          authoring: { isNewItem: true },
        });

      it('accepts a hue on the whole wheel with a picture', () => {
        expect(colourCodes(colourItem())).toEqual([]);
        expect(colourCodes(colourItem({ revealSeconds: 6, step: 1 }))).toEqual(
          [],
        );
      });

      it('refuses an authored sub-range: the wheel is the range', () => {
        expect(colourCodes(colourItem({ min: 100, max: 300 }))).toContain(
          'CLOSEST_COLOUR_RANGE_INVALID',
        );
      });

      it('refuses 360 as a target: it is the same red as 0', () => {
        expect(
          colourCodes(
            colourItem(
              {},
              {
                answerPayload: {
                  mode: ChallengeAnswerMode.CLOSEST,
                  correctValue: 360,
                } as const,
              },
            ),
          ),
        ).toContain('CLOSEST_COLOUR_TARGET_INVALID');
      });

      it.each([0, 11, 2.5, '4'])('refuses a reveal of %p seconds', (reveal) => {
        expect(colourCodes(colourItem({ revealSeconds: reveal }))).toContain(
          'CLOSEST_COLOUR_REVEAL_INVALID',
        );
      });

      it('refuses a colour question with no picture', () => {
        expect(colourCodes(colourItem({}, { media: undefined }))).toContain(
          'CLOSEST_COLOUR_IMAGE_REQUIRED',
        );
      });
    });

    describe('a picture that is taken away («كم واحد في الصورة؟»)', () => {
      const crowdCodes = (
        pictureSeconds: unknown,
        overrides: Record<string, unknown> = {},
      ) =>
        codes({
          item: contentItem({
            compatibleChallengeTypeIds: ['closest'],
            answerPayload: {
              mode: ChallengeAnswerMode.CLOSEST,
              correctValue: 22,
            } as const,
            media: {
              type: ContentMediaType.IMAGE,
              assets: [{ url: 'https://cdn/crowd.webp' }],
            },
            mechanicPayload: {
              closestSlider: {
                mode: 'numeric-range',
                min: 0,
                max: 60,
                step: 1,
                pictureSeconds,
              },
            },
            ...overrides,
          }),
          challengeTypes: typeMap(closest),
          authoring: { isNewItem: true },
        });

      it('accepts a look of a few seconds at a picture', () => {
        expect(crowdCodes(6)).toEqual([]);
      });

      it.each([0, 1, 16, 2.5, '6'])('refuses a look of %p seconds', (shown) => {
        expect(crowdCodes(shown)).toContain('CLOSEST_PICTURE_SECONDS_INVALID');
      });

      it('refuses one with no picture', () => {
        expect(crowdCodes(6, { media: undefined })).toContain(
          'CLOSEST_PICTURE_REQUIRED',
        );
      });
    });

    describe('voice-mimic («تقليد الصوت»)', () => {
      const audioClip = {
        type: ContentMediaType.AUDIO,
        assets: [{ url: 'https://cdn/voice-clip.mp3' }],
      };
      const voiceItem = (
        slider: Record<string, unknown> = {},
        overrides: Record<string, unknown> = {},
      ) =>
        contentItem({
          compatibleChallengeTypeIds: ['closest'],
          answerPayload: {
            mode: ChallengeAnswerMode.CLOSEST,
            correctValue: 100,
          } as const,
          media: audioClip,
          mechanicPayload: {
            closestSlider: {
              mode: 'voice-mimic',
              min: 0,
              max: 100,
              clipKind: 'speech',
              ...slider,
            },
          },
          ...overrides,
        });
      const voiceCodes = (item: ReturnType<typeof voiceItem>) =>
        codes({
          item,
          challengeTypes: typeMap(closest),
          authoring: { isNewItem: true },
        });

      it('accepts valid speech and sound-effect items with audio media', () => {
        expect(voiceCodes(voiceItem())).toEqual([]);
        expect(
          voiceCodes(
            voiceItem({
              clipKind: 'speech',
              step: 1,
              maxRecordSeconds: 8,
              targetTranscript: 'يا هلا والله',
            }),
          ),
        ).toEqual([]);
        expect(
          voiceCodes(
            voiceItem({
              clipKind: 'sound-effect',
              maxRecordSeconds: 3,
            }),
          ),
        ).toEqual([]);
        expect(
          voiceCodes(
            voiceItem({
              clipKind: 'sound-effect',
              maxRecordSeconds: 10,
            }),
          ),
        ).toEqual([]);
      });

      it.each([
        { min: 10, max: 100 },
        { min: 0, max: 90 },
        { min: 0, max: 360 },
      ])('refuses a non-0..100 range %p', (rangeOverride) => {
        expect(voiceCodes(voiceItem(rangeOverride))).toContain(
          'CLOSEST_VOICE_RANGE_INVALID',
        );
      });

      it.each([0, 50, 99])(
        'refuses correctValue %p when target must be 100',
        (correctValue) => {
          expect(
            voiceCodes(
              voiceItem(
                {},
                {
                  answerPayload: {
                    mode: ChallengeAnswerMode.CLOSEST,
                    correctValue,
                  } as const,
                },
              ),
            ),
          ).toContain('CLOSEST_VOICE_TARGET_INVALID');
        },
      );

      it.each([undefined, '', 'music', 'voice', 123])(
        'refuses invalid clipKind %p',
        (clipKind) => {
          expect(voiceCodes(voiceItem({ clipKind }))).toContain(
            'CLOSEST_VOICE_CLIP_KIND_INVALID',
          );
        },
      );

      it.each([0, 2, 11, 4.5, '8'])(
        'refuses invalid maxRecordSeconds %p',
        (maxRecordSeconds) => {
          expect(voiceCodes(voiceItem({ maxRecordSeconds }))).toContain(
            'CLOSEST_VOICE_RECORD_SECONDS_INVALID',
          );
        },
      );

      it('refuses missing, non-audio, or empty audio media', () => {
        expect(voiceCodes(voiceItem({}, { media: undefined }))).toContain(
          'CLOSEST_VOICE_AUDIO_REQUIRED',
        );
        expect(
          voiceCodes(
            voiceItem(
              {},
              {
                media: {
                  type: ContentMediaType.IMAGE,
                  assets: [{ url: 'https://cdn/pic.webp' }],
                },
              },
            ),
          ),
        ).toContain('CLOSEST_VOICE_AUDIO_REQUIRED');
        expect(
          voiceCodes(
            voiceItem(
              {},
              {
                media: {
                  type: ContentMediaType.AUDIO,
                  assets: [],
                },
              },
            ),
          ),
        ).toContain('CLOSEST_VOICE_AUDIO_REQUIRED');
        expect(
          voiceCodes(
            voiceItem(
              {},
              {
                media: {
                  type: ContentMediaType.AUDIO,
                  assets: [{ url: '   ' }],
                },
              },
            ),
          ),
        ).toContain('CLOSEST_VOICE_AUDIO_REQUIRED');
      });
    });

    /**
     * The whole point of the rule being an authoring rule: content written
     * before the slider existed is still correct content, and asking to edit its
     * prompt must not turn it into a blocker.
     */
    it('leaves an existing legacy item valid', () => {
      expect(
        codes({ item: numericItem(), challengeTypes: typeMap(closest) }),
      ).toEqual([]);
      expect(
        codes({
          item: numericItem(),
          challengeTypes: typeMap(closest),
          authoring: { isNewItem: false },
        }),
      ).toEqual([]);
    });

    /**
     * A numeric item authored only for RYO is not Closest content. RYO accepts
     * CLOSEST-mode items and renders no slider, so demanding a continuum there
     * would be the guard reaching past what it is for.
     */
    it('does not demand a continuum from a numeric item authored only for RYO', () => {
      expect(
        codes({
          item: numericItem({ compatibleChallengeTypeIds: ['challenge-ryo'] }),
          challengeTypes: typeMap(ryo),
          authoring: { isNewItem: true },
        }),
      ).not.toContain('CLOSEST_SLIDER_MODE_REQUIRED');
    });

    it('still validates the continuum a new item did choose', () => {
      expect(
        codes({
          item: numericItem({
            mechanicPayload: {
              closestSlider: { mode: 'numeric-range', min: 0, max: 10 },
            },
          }),
          challengeTypes: typeMap(closest),
          authoring: { isNewItem: true },
        }),
      ).toContain('CLOSEST_SLIDER_TARGET_OUT_OF_RANGE');
      expect(
        codes({
          item: numericItem({
            mechanicPayload: {
              closestSlider: {
                mode: 'between-anchors',
                min: 0,
                max: 100,
                leftAnchor: 'نفس الشيء',
                rightAnchor: 'نفس الشيء',
              },
            },
          }),
          challengeTypes: typeMap(closest),
          authoring: { isNewItem: true },
        }),
      ).toContain('CLOSEST_SLIDER_ANCHORS_INVALID');
    });
  });

  it('accepts the plural of a unit, and refuses one with no unit or too long', () => {
    const closest = challengeType({
      id: 'closest',
      family: ChallengeFamily.COOP,
      answerMode: ChallengeAnswerMode.CLOSEST,
    });
    const counted = (slider: Record<string, unknown>) =>
      codes({
        item: contentItem({
          compatibleChallengeTypeIds: ['closest'],
          answerPayload: {
            mode: ChallengeAnswerMode.CLOSEST,
            correctValue: 7,
          } as const,
          mechanicPayload: {
            closestSlider: {
              mode: 'numeric-range',
              min: 0,
              max: 40,
              step: 1,
              ...slider,
            },
          },
        }),
        challengeTypes: typeMap(closest),
      });
    expect(counted({ unit: 'دولة', unitPlural: 'دول' })).toEqual([]);
    expect(counted({ unitPlural: 'دول' })).toContain(
      'CLOSEST_SLIDER_UNIT_PLURAL_INVALID',
    );
    for (const unitPlural of ['', 'س'.repeat(21), 7])
      expect(counted({ unit: 'دولة', unitPlural })).toContain(
        'CLOSEST_SLIDER_UNIT_PLURAL_INVALID',
      );
  });

  /**
   * A calendar year and a count can be the same number, so nothing about the
   * value decides how it is written. The author says, explicitly.
   */
  it('accepts an authored calendar-year slider and refuses a unit on one', () => {
    const closest = challengeType({
      id: 'closest',
      family: ChallengeFamily.COOP,
      answerMode: ChallengeAnswerMode.CLOSEST,
    });
    const yearItem = (slider: Record<string, unknown>) =>
      contentItem({
        compatibleChallengeTypeIds: ['closest'],
        answerPayload: {
          mode: ChallengeAnswerMode.CLOSEST,
          correctValue: 1930,
        } as const,
        mechanicPayload: { closestSlider: slider },
      });
    const base = {
      mode: 'numeric-range',
      min: 1900,
      max: 1950,
      step: 1,
    } as const;

    expect(
      codes({
        item: yearItem({ ...base, displayFormat: 'calendar-year' }),
        challengeTypes: typeMap(closest),
      }),
    ).toEqual([]);
    // A year is a value, not an amount of anything.
    expect(
      codes({
        item: yearItem({
          ...base,
          displayFormat: 'calendar-year',
          unit: 'سنة',
        }),
        challengeTypes: typeMap(closest),
      }),
    ).toContain('CLOSEST_SLIDER_YEAR_UNIT_FORBIDDEN');
    expect(
      codes({
        item: yearItem({ ...base, displayFormat: 'gregorian' }),
        challengeTypes: typeMap(closest),
      }),
    ).toContain('CLOSEST_SLIDER_DISPLAY_FORMAT_INVALID');
    // An ordinary quantity of the same magnitude keeps its unit, and an item
    // authored before the field existed stays valid without one.
    expect(
      codes({
        item: yearItem({
          mode: 'numeric-range',
          min: 0,
          max: 3000,
          unit: 'هدف',
        }),
        challengeTypes: typeMap(closest),
      }),
    ).toEqual([]);
    expect(
      codes({
        item: yearItem({ mode: 'numeric-range', min: 0, max: 3000 }),
        challengeTypes: typeMap(closest),
      }),
    ).toEqual([]);
  });

  it('validates optional closest slider metadata while preserving legacy items', () => {
    const closest = challengeType({
      id: 'closest',
      family: ChallengeFamily.COOP,
      answerMode: ChallengeAnswerMode.CLOSEST,
    });
    const base = {
      compatibleChallengeTypeIds: ['closest'],
      answerPayload: {
        mode: ChallengeAnswerMode.CLOSEST,
        correctValue: 50,
      } as const,
    };
    expect(
      codes({ item: contentItem(base), challengeTypes: typeMap(closest) }),
    ).toEqual([]);
    expect(
      codes({
        item: contentItem({
          ...base,
          mechanicPayload: {
            closestSlider: { mode: 'numeric-range', min: 60, max: 20, step: 0 },
          },
        }),
        challengeTypes: typeMap(closest),
      }),
    ).toEqual(
      expect.arrayContaining([
        'CLOSEST_SLIDER_RANGE_INVALID',
        'CLOSEST_SLIDER_STEP_INVALID',
      ]),
    );
    expect(
      codes({
        item: contentItem({
          ...base,
          mechanicPayload: {
            closestSlider: {
              mode: 'between-anchors',
              min: 0,
              max: 100,
              leftAnchor: 'بارد',
              rightAnchor: 'بارد',
            },
          },
        }),
        challengeTypes: typeMap(closest),
      }),
    ).toContain('CLOSEST_SLIDER_ANCHORS_INVALID');
  });

  it('validates split payload structure', () => {
    const coopSplit = challengeType({
      id: 'challenge-ryo',
      family: ChallengeFamily.COOP,
      answerMode: ChallengeAnswerMode.SPLIT,
    });
    expect(
      codes({
        item: contentItem({
          answerPayload: {
            mode: ChallengeAnswerMode.SPLIT,
            splitPayload: { fragments: [{ seat: 1, clue: { ar: 'نصف' } }] },
            acceptedAnswers: ['ميسي'],
          },
        }),
        challengeTypes: typeMap(coopSplit),
      }),
    ).toContain('SPLIT_PAYLOAD_REQUIRES_FRAGMENTS');

    expect(
      codes({
        item: contentItem({
          answerPayload: {
            mode: ChallengeAnswerMode.SPLIT,
            splitPayload: {
              fragments: [
                { seat: 1, clue: { ar: 'نصف' } },
                { seat: 1, clue: { ar: 'النصف الآخر' } },
              ],
            },
            acceptedAnswers: ['ميسي'],
          },
        }),
        challengeTypes: typeMap(coopSplit),
      }),
    ).toContain('DUPLICATE_SPLIT_FRAGMENT_SEAT');
  });

  it('validates vote consensus rules', () => {
    const relational = challengeType({
      id: 'challenge-ryo',
      family: ChallengeFamily.RELATIONAL,
      answerMode: ChallengeAnswerMode.VOTE,
    });
    expect(
      codes({
        item: contentItem({
          answerPayload: {
            mode: ChallengeAnswerMode.VOTE,
            consensusRule: 'unanimous' as unknown as VoteConsensusRule,
          },
        }),
        challengeTypes: typeMap(relational),
      }),
    ).toContain('INVALID_VOTE_CONSENSUS_RULE');
  });

  it('requires an RYO item to be multiple choice or a numeric estimate', () => {
    const ryo = challengeType({ id: 'challenge-ryo' });
    expect(
      codes({
        item: contentItem({
          answerPayload: { mode: ChallengeAnswerMode.RYO, options: null },
        }),
        challengeTypes: typeMap(ryo),
      }),
    ).toContain('RYO_PAYLOAD_INCOMPLETE');
  });

  describe('Top 5 content contract', () => {
    const top5 = challengeType({
      id: 'challenge-top-5',
      slug: 'top-5',
      family: ChallengeFamily.SIGNATURE,
      answerMode: ChallengeAnswerMode.TOP_5,
    });
    const entry = (index: number, rank: number | null) => ({
      id: `entry-${index}`,
      label: `مدخل ${index}`,
      rank,
    });
    // Five ranked 1..5 and five traps: the only shape the mechanic can score.
    const validEntries = [
      ...[1, 2, 3, 4, 5].map((rank) => entry(rank, rank)),
      ...[6, 7, 8, 9, 10].map((index) => entry(index, null)),
    ];
    const payload = (overrides: Record<string, unknown> = {}) => ({
      variant: 'keep-or-give',
      title: 'أفضل 5',
      instruction: 'احتفظ بالبطاقة أو دسّها للخصم',
      rankingBasis: 'الترتيب الرسمي',
      sourceLabel: 'المصدر الرسمي',
      sourceUrl: 'https://example.com/ranking',
      asOfDate: '2026-08-04',
      entries: validEntries,
      ...overrides,
    });
    const evaluateTop5 = (overrides: Record<string, unknown> = {}) =>
      codes({
        item: contentItem({
          compatibleChallengeTypeIds: [top5.id],
          answerPayload: { mode: ChallengeAnswerMode.TOP_5 },
          mechanicPayload: payload(overrides),
        }),
        challengeTypes: typeMap(top5),
      });

    it('accepts exactly ten entries with ranks 1..5 and five traps', () => {
      expect(evaluateTop5()).toEqual([]);
    });

    it('rejects anything other than ten entries', () => {
      expect(evaluateTop5({ entries: validEntries.slice(0, 9) })).toEqual(
        expect.arrayContaining(['TOP5_ENTRY_COUNT_INVALID']),
      );
      expect(
        evaluateTop5({ entries: [...validEntries, entry(11, null)] }),
      ).toEqual(expect.arrayContaining(['TOP5_ENTRY_COUNT_INVALID']));
    });

    it('rejects a rank set that is not exactly 1..5', () => {
      expect(
        evaluateTop5({
          entries: [
            ...[1, 2, 3, 4, 6].map((rank) => entry(rank, rank)),
            ...[6, 7, 8, 9, 10].map((index) => entry(index + 100, null)),
          ],
        }),
      ).toEqual(expect.arrayContaining(['TOP5_RANKS_INVALID']));
      // A repeated rank is two claims to the same position.
      expect(
        evaluateTop5({
          entries: [
            ...[1, 2, 3, 4].map((rank) => entry(rank, rank)),
            entry(50, 4),
            ...[6, 7, 8, 9, 10].map((index) => entry(index, null)),
          ],
        }),
      ).toEqual(expect.arrayContaining(['TOP5_RANKS_INVALID']));
    });

    it('rejects a ranked/trap split that is not five and five', () => {
      expect(
        evaluateTop5({
          entries: [
            ...[1, 2, 3, 4, 5].map((rank) => entry(rank, rank)),
            entry(6, 5),
            ...[7, 8, 9, 10].map((index) => entry(index, null)),
          ],
        }),
      ).toEqual(
        expect.arrayContaining([
          'TOP5_RANKED_COUNT_INVALID',
          'TOP5_TRAP_COUNT_INVALID',
        ]),
      );
    });

    it('rejects duplicate entry ids and duplicate labels', () => {
      expect(
        evaluateTop5({
          entries: [
            ...validEntries.slice(0, 9),
            { ...entry(99, null), id: 'entry-1' },
          ],
        }),
      ).toEqual(expect.arrayContaining(['TOP5_DUPLICATE_ENTRY_ID']));
      expect(
        evaluateTop5({
          entries: [
            ...validEntries.slice(0, 9),
            { id: 'entry-99', label: 'مدخل 1', rank: null },
          ],
        }),
      ).toEqual(expect.arrayContaining(['TOP5_DUPLICATE_ENTRY_LABEL']));
    });

    it('treats a missing rank as unclassified rather than a trap', () => {
      // `undefined` means the author never said; `null` means they said "trap".
      // Collapsing the two would invent a correctness claim.
      expect(
        evaluateTop5({
          entries: [
            ...validEntries.slice(0, 9),
            { id: 'entry-10', label: 'مدخل 10' },
          ],
        }),
      ).toEqual(expect.arrayContaining(['TOP5_RANK_MISSING']));
    });

    it('refuses the retired Top 10 poison-deck payload outright', () => {
      expect(evaluateTop5({ variant: 'poison-deck' })).toEqual(
        expect.arrayContaining(['TOP5_VARIANT_INVALID']),
      );
    });
  });

  it('accepts every medium through the same mechanic, and requires assets when a type is set', () => {
    // Media belongs to the ContentItem, so one mechanic plays text, image,
    // audio, and video without any per-mechanic media configuration. What a
    // video clip itself must be is `content-video-clip.policy.spec.ts`.
    expect(evaluate().blockers).toEqual([]);
    for (const type of [
      ContentMediaType.IMAGE,
      ContentMediaType.AUDIO,
      ContentMediaType.VIDEO,
    ]) {
      const asset =
        type === ContentMediaType.VIDEO
          ? {
              url: '/uploads/world-content/content-items/video/clip-1.mp4',
              durationMs: 8_000,
            }
          : { url: '/asset' };
      expect(
        codes({ item: contentItem({ media: { type, assets: [asset] } }) }),
      ).toEqual([]);
    }
    expect(
      codes({
        item: contentItem({
          media: { type: ContentMediaType.IMAGE, assets: [] },
        }),
      }),
    ).toContain('CONTENT_MEDIA_ASSETS_REQUIRED');
  });

  it('requires an Arabic prompt', () => {
    expect(codes({ item: contentItem({ prompt: { ar: '  ' } }) })).toContain(
      'CONTENT_PROMPT_REQUIRED',
    );
  });

  it('lets Relational-only content be marked reusable across sessions', () => {
    const relational = challengeType({
      id: 'challenge-relational',
      family: ChallengeFamily.RELATIONAL,
      answerMode: ChallengeAnswerMode.VOTE,
    });
    const report = policy.evaluate({
      item: contentItem({
        compatibleChallengeTypeIds: [relational.id],
        answerPayload: {
          mode: ChallengeAnswerMode.VOTE,
          consensusRule: VoteConsensusRule.MAJORITY,
        },
        isReusableAcrossSessions: true,
        status: ContentItemStatus.READY,
      }),
      scope: scope(),
      challengeTypes: typeMap(relational),
    });
    expect(report.blockers).toEqual([]);
    expect(report.warnings).toEqual([]);
    expect(policy.isSessionReuseExempt([ChallengeFamily.RELATIONAL])).toBe(
      true,
    );
    expect(
      policy.defaultReuseAcrossSessions([ChallengeFamily.RELATIONAL]),
    ).toBe(true);
  });

  it('does not exempt content that is also playable outside Relational', () => {
    expect(
      policy.isSessionReuseExempt([
        ChallengeFamily.RELATIONAL,
        ChallengeFamily.RYO,
      ]),
    ).toBe(false);
    expect(policy.defaultReuseAcrossSessions([ChallengeFamily.RYO])).toBe(
      false,
    );
    expect(
      evaluate({
        item: contentItem({ isReusableAcrossSessions: true }),
      }).warnings.map((problem) => problem.code),
    ).toContain('NON_RELATIONAL_CONTENT_MARKED_REUSABLE');
  });

  it('rejects legacy point and difficulty fields', () => {
    const problems = policy
      .findLegacyFields({
        points: 400,
        difficulty: 'hard',
        correctAnswer: 'فرنسا',
        hostDecision: 'approved',
      })
      .map((problem) => problem.details?.field);
    expect(problems).toEqual([
      'points',
      'difficulty',
      'correctAnswer',
      'hostDecision',
    ]);
    expect(policy.findLegacyFields({ prompt: { ar: 'سؤال' } })).toEqual([]);
  });

  describe('الكومبو content contract', () => {
    // Combo plays a run of four questions of rising difficulty, so the stage is
    // the item's position in that run. It is validated here, at authoring time,
    // by the same predicate the plan builder uses at launch.
    const comboType = () =>
      challengeType({
        id: 'challenge-combo',
        slug: 'combo',
        answerMode: ChallengeAnswerMode.MATCH,
      });

    const comboItem = (comboStage: unknown) =>
      contentItem({
        compatibleChallengeTypeIds: ['challenge-combo'],
        answerPayload: {
          mode: ChallengeAnswerMode.MATCH,
          acceptedAnswers: ['ناروتو'],
        },
        ...(comboStage === undefined
          ? {}
          : { mechanicPayload: { comboStage } }),
      });

    const comboCodes = (comboStage: unknown) =>
      codes({
        item: comboItem(comboStage),
        challengeTypes: typeMap(comboType()),
      });

    it.each([1, 2, 3, 4])('accepts stage %s', (stage) => {
      expect(comboCodes(stage)).not.toContain('COMBO_ITEM_STAGE_INVALID');
    });

    it('rejects an item authored with no stage at all', () => {
      // Saving cleanly and failing at launch is the worst time to find this.
      expect(comboCodes(undefined)).toContain('COMBO_ITEM_STAGE_INVALID');
    });

    it.each([0, 5, -1, 1.5, '3', 'hard', null, true])(
      'rejects %p as a stage',
      (stage) => {
        expect(comboCodes(stage)).toContain('COMBO_ITEM_STAGE_INVALID');
      },
    );

    it('accepts an optional answer-library link and rejects a malformed one', () => {
      const linked = (mechanicPayload: Record<string, unknown>) =>
        codes({
          item: contentItem({
            compatibleChallengeTypeIds: ['challenge-combo'],
            answerPayload: {
              mode: ChallengeAnswerMode.MATCH,
              acceptedAnswers: ['ناروتو'],
            },
            mechanicPayload: { comboStage: 1, ...mechanicPayload },
          }),
          challengeTypes: typeMap(comboType()),
        });
      expect(
        linked({ answerKey: 'ناروتو', answerKind: 'character' }),
      ).not.toContain('ANSWER_KEY_INVALID');
      expect(linked({})).not.toContain('ANSWER_KEY_INVALID');
      expect(linked({ answerKey: 'إيتاتشي' })).toContain('ANSWER_KEY_INVALID');
      expect(linked({ answerKey: 'ناروتو', answerKind: 'planet' })).toContain(
        'ANSWER_KEY_INVALID',
      );
    });

    it('leaves other mechanics alone', () => {
      // An RYO item has no business carrying a Combo stage, and must not be
      // asked for one.
      expect(codes()).not.toContain('COMBO_ITEM_STAGE_INVALID');
    });
  });

  describe('القنبلة content contract', () => {
    // Bomb has no payload of its own: a Bomb item is an ordinary picture question.
    // What it needs is a shape, and it is checked here with the same function the
    // launch path runs, so nothing the form accepts can fail a launch on shape.
    const bombType = () =>
      challengeType({
        id: 'challenge-bomb',
        slug: 'bomb',
        family: ChallengeFamily.COOP,
        answerMode: ChallengeAnswerMode.MATCH,
      });

    const bombItem = (overrides: Record<string, unknown> = {}) =>
      contentItem({
        compatibleChallengeTypeIds: ['challenge-bomb'],
        prompt: { ar: 'من هذا اللاعب؟' },
        media: {
          type: ContentMediaType.IMAGE,
          assets: [{ url: 'https://example.test/a.jpg' }],
        },
        answerPayload: {
          mode: ChallengeAnswerMode.MATCH,
          acceptedAnswers: ['ميسي'],
        },
        status: ContentItemStatus.READY,
        ...overrides,
      });

    const bombCodes = (overrides: Record<string, unknown> = {}) =>
      codes({
        item: bombItem(overrides),
        challengeTypes: typeMap(bombType()),
      });

    it('accepts a picture question with match answers', () => {
      expect(bombCodes()).toEqual([]);
    });

    it('judges a draft by its shape, not by its not being READY yet', () => {
      expect(bombCodes({ status: ContentItemStatus.DRAFT })).toEqual([]);
      // A draft with a real shape problem is still caught.
      expect(
        bombCodes({
          status: ContentItemStatus.DRAFT,
          media: { type: ContentMediaType.IMAGE, assets: [{ url: ' ' }] },
        }),
      ).toContain('BOMB_ITEM_IMAGE_URL_REQUIRED');
    });

    it('accepts a text-only question with match answers', () => {
      expect(bombCodes({ media: undefined })).toEqual([]);
    });

    it('accepts an audio question with match answers', () => {
      expect(
        bombCodes({
          media: {
            type: ContentMediaType.AUDIO,
            assets: [{ url: '/a.mp3', altText: 'صوت' }],
          },
        }),
      ).toEqual([]);
    });

    it('rejects an image asset with empty URL', () => {
      expect(
        bombCodes({
          media: {
            type: ContentMediaType.IMAGE,
            assets: [{ url: ' ' }],
          },
        }),
      ).toContain('BOMB_ITEM_IMAGE_URL_REQUIRED');
    });

    it('rejects an audio asset with empty URL', () => {
      expect(
        bombCodes({
          media: {
            type: ContentMediaType.AUDIO,
            assets: [{ url: ' ' }],
          },
        }),
      ).toContain('BOMB_ITEM_AUDIO_URL_REQUIRED');
    });

    it('rejects an unsupported media type in Bomb', () => {
      expect(
        bombCodes({
          media: {
            type: ContentMediaType.VIDEO,
            assets: [{ url: '/v.mp4' }],
          },
        }),
      ).toContain('BOMB_ITEM_MEDIA_UNSUPPORTED');
    });

    it('requires an Arabic prompt', () => {
      expect(bombCodes({ prompt: { ar: '   ' } })).toContain(
        'BOMB_ITEM_PROMPT_REQUIRED',
      );
    });

    it('requires at least one accepted answer', () => {
      expect(
        bombCodes({
          answerPayload: {
            mode: ChallengeAnswerMode.MATCH,
            acceptedAnswers: [],
          },
        }),
      ).toContain('BOMB_ITEM_ANSWERS_INVALID');
    });

    it('lets a text card accept many names, and only a text card', () => {
      const many = {
        answerPayload: {
          mode: ChallengeAnswerMode.MATCH,
          acceptedAnswers: Array.from({ length: 70 }, (_, i) => `دولة ${i}`),
        },
      };
      expect(bombCodes(many)).toContain('BOMB_ITEM_ANSWERS_INVALID');
      expect(
        bombCodes({
          ...many,
          mechanicPayload: { bombTextCard: { text: 'دولار، غير أمريكا' } },
        }),
      ).toEqual([]);
    });

    it('rejects two spellings that normalize to the same answer', () => {
      expect(
        bombCodes({
          answerPayload: {
            mode: ChallengeAnswerMode.MATCH,
            acceptedAnswers: ['ميسي', 'ميسي '],
          },
        }),
      ).toContain('BOMB_ITEM_ANSWER_DUPLICATE');
    });

    it('does not impose the run-level count on a single item', () => {
      // 10–30 items is a property of a *challenge*, not of an item. Applying it
      // here would make every Bomb item unauthorable.
      expect(bombCodes()).not.toContain('BOMB_ITEM_COUNT_INVALID');
    });

    it('leaves other mechanics alone', () => {
      // An RYO item has no image and must not be asked for one.
      expect(codes()).not.toContain('BOMB_ITEM_MEDIA_REQUIRED');
    });
  });

  describe('المرحلة content contract', () => {
    // Difficulty is the risk band a team elects before the question is drawn, so
    // an item without one has no pool to be drawn from. It is Marhala's own
    // metadata: never a shared `difficulty`, and never Combo's `comboStage`.
    const marhalaType = () =>
      challengeType({
        id: 'challenge-marhala',
        slug: 'marhala',
        family: ChallengeFamily.SIGNATURE,
        answerMode: ChallengeAnswerMode.MATCH,
      });

    const marhalaItem = (marhalaDifficulty: unknown) =>
      contentItem({
        compatibleChallengeTypeIds: ['challenge-marhala'],
        answerPayload: {
          mode: ChallengeAnswerMode.MATCH,
          acceptedAnswers: ['ماريو'],
        },
        ...(marhalaDifficulty === undefined
          ? {}
          : { mechanicPayload: { marhalaDifficulty } }),
      });

    const marhalaCodes = (marhalaDifficulty: unknown) =>
      codes({
        item: marhalaItem(marhalaDifficulty),
        challengeTypes: typeMap(marhalaType()),
      });

    it.each(['easy', 'medium', 'hard'])('accepts %s', (difficulty) => {
      expect(marhalaCodes(difficulty)).not.toContain(
        'MARHALA_ITEM_DIFFICULTY_INVALID',
      );
    });

    it('rejects an item authored with no difficulty', () => {
      expect(marhalaCodes(undefined)).toContain(
        'MARHALA_ITEM_DIFFICULTY_INVALID',
      );
    });

    // 'سهل' is the label the Admin form shows; the value it must persist is
    // 'easy'. A client that sends the label instead is refused here, so the form's
    // own validation is a convenience rather than the guarantee.
    it.each([
      null,
      '',
      'EASY',
      'Easy',
      'impossible',
      'سهل',
      'متوسط',
      'صعب',
      1,
      0,
      true,
      {},
      ['hard'],
    ])('rejects %p as a difficulty', (difficulty) => {
      expect(marhalaCodes(difficulty)).toContain(
        'MARHALA_ITEM_DIFFICULTY_INVALID',
      );
    });

    it('does not accept a Combo stage in its place', () => {
      // The two are different concepts; sharing the field would let one
      // mechanic's rebalance change the other's gameplay.
      expect(
        codes({
          item: contentItem({
            compatibleChallengeTypeIds: ['challenge-marhala'],
            answerPayload: {
              mode: ChallengeAnswerMode.MATCH,
              acceptedAnswers: ['ماريو'],
            },
            mechanicPayload: { comboStage: 2 },
          }),
          challengeTypes: typeMap(marhalaType()),
        }),
      ).toContain('MARHALA_ITEM_DIFFICULTY_INVALID');
    });

    it('leaves other mechanics alone', () => {
      expect(codes()).not.toContain('MARHALA_ITEM_DIFFICULTY_INVALID');
    });
  });

  describe('المرحلة multiple-choice transition', () => {
    const marhalaType = () =>
      challengeType({
        id: 'challenge-marhala',
        slug: 'marhala',
        family: ChallengeFamily.SIGNATURE,
        answerMode: ChallengeAnswerMode.MATCH,
      });
    const bombType = () =>
      challengeType({
        id: 'challenge-bomb',
        slug: 'bomb',
        family: ChallengeFamily.COOP,
        answerMode: ChallengeAnswerMode.MATCH,
      });
    const options = (count: number) =>
      ['ليون', 'باريس', 'مدريد', 'روما', 'برلين']
        .slice(0, count)
        .map((ar, index) => ({ id: 'abcde'[index], label: { ar } }));
    const mcItem = (typeId: string, count: number, extra = {}) =>
      contentItem({
        compatibleChallengeTypeIds: [typeId],
        answerPayload: {
          mode: ChallengeAnswerMode.MULTIPLE_CHOICE,
          options: options(count),
          correctOptionId: 'a',
        },
        mechanicPayload: { marhalaDifficulty: 'easy' },
        ...extra,
      });

    it('المرحلة multiple-choice item with 3 options gives MARHALA_ITEM_CHOICES_INVALID', () => {
      const result = codes({
        item: mcItem('challenge-marhala', 3),
        challengeTypes: typeMap(marhalaType()),
      });
      expect(result).toContain('MARHALA_ITEM_CHOICES_INVALID');
      expect(result).not.toContain(
        'ANSWER_PAYLOAD_INCOMPATIBLE_WITH_CHALLENGE',
      );
    });

    it('accepts a المرحلة multiple-choice item with four options', () => {
      expect(
        codes({
          item: mcItem('challenge-marhala', 4),
          challengeTypes: typeMap(marhalaType()),
        }),
      ).toEqual([]);
    });

    it('refuses a المرحلة multiple-choice item with a duplicate label', () => {
      const item = mcItem('challenge-marhala', 4);
      (item.answerPayload as any).options[1].label.ar = 'ليـون ';
      expect(codes({ item, challengeTypes: typeMap(marhalaType()) })).toContain(
        'MARHALA_ITEM_CHOICES_INVALID',
      );
    });

    it('المرحلة match item is still valid during the transition', () => {
      expect(
        codes({
          item: contentItem({
            compatibleChallengeTypeIds: ['challenge-marhala'],
            answerPayload: {
              mode: ChallengeAnswerMode.MATCH,
              acceptedAnswers: ['ماريو'],
            },
            mechanicPayload: { marhalaDifficulty: 'easy' },
          }),
          challengeTypes: typeMap(marhalaType()),
        }),
      ).toEqual([]);
    });

    it('a Bomb challenge still refuses a multiple-choice item', () => {
      expect(
        codes({
          item: mcItem('challenge-bomb', 4, { mechanicPayload: undefined }),
          challengeTypes: typeMap(bombType()),
        }),
      ).toContain('ANSWER_PAYLOAD_INCOMPATIBLE_WITH_CHALLENGE');
    });
  });

  describe('First Note content', () => {
    const firstNoteType = () =>
      challengeType({
        id: 'challenge-first-note',
        slug: 'first-note',
        family: ChallengeFamily.SIGNATURE,
        answerMode: ChallengeAnswerMode.FIRST_NOTE,
      });
    const firstNoteItem = (overrides: Record<string, unknown> = {}) =>
      contentItem({
        compatibleChallengeTypeIds: ['challenge-first-note'],
        answerPayload: {
          mode: ChallengeAnswerMode.MATCH,
          acceptedAnswers: ['الأماكن'],
        },
        media: {
          type: ContentMediaType.AUDIO,
          assets: [{ url: 'https://cdn/song.mp3' }],
        },
        mechanicPayload: {
          variant: 'first-note',
          contextualClue: { ar: 'أغنية خليجية من التسعينات' },
        },
        ...overrides,
      });
    const firstNoteCodes = (overrides: Record<string, unknown> = {}) =>
      codes({
        item: firstNoteItem(overrides),
        challengeTypes: typeMap(firstNoteType()),
      });

    it('accepts one contextual clue, MATCH answers, and canonical audio', () => {
      expect(firstNoteCodes()).not.toContain('FIRST_NOTE_STRUCTURE_INVALID');
    });
    it('rejects a missing clue', () => {
      expect(
        firstNoteCodes({ mechanicPayload: { variant: 'first-note' } }),
      ).toContain('FIRST_NOTE_STRUCTURE_INVALID');
    });
    it('rejects missing or non-audio media', () => {
      expect(firstNoteCodes({ media: undefined })).toContain(
        'FIRST_NOTE_STRUCTURE_INVALID',
      );
      expect(
        firstNoteCodes({
          media: {
            type: ContentMediaType.IMAGE,
            assets: [{ url: 'https://cdn/song.webp' }],
          },
        }),
      ).toContain('FIRST_NOTE_STRUCTURE_INVALID');
    });
  });

  describe('Moving XO authoring (roadmap §23.11)', () => {
    // The mechanic plays an ordinary ContentItem. These tests therefore only ever
    // build ordinary items — the point of the contract is that nothing bespoke is
    // needed, and a fixture that invented a Moving XO payload would hide that.
    const movingXo = (overrides: Partial<ChallengeTypeView> = {}) =>
      challengeType({
        id: 'challenge-moving-xo',
        slug: MOVING_XO_SLUG,
        family: ChallengeFamily.SIGNATURE,
        answerMode: ChallengeAnswerMode.MOVING_XO,
        ...overrides,
      });

    const puzzleScope = (slug: string, overrides: Partial<ScopeView> = {}) =>
      scope({
        id: `scope-${slug}`,
        worldId: 'world-puzzles',
        name: slug,
        slug,
        ...overrides,
      });

    const resolvedImage = {
      type: ContentMediaType.IMAGE,
      assets: [{ url: 'https://cdn.akwaan.test/puzzle.png' }],
    };

    const puzzleItem = (overrides: Partial<ContentItemView> = {}) =>
      contentItem({
        worldId: 'world-puzzles',
        scopeId: 'scope-wordplay-letters',
        prompt: { ar: 'أي كلمة تتكوّن من حروف «رطش»؟' },
        compatibleChallengeTypeIds: ['challenge-moving-xo'],
        ...overrides,
      });

    const judge = (
      item: ContentItemView,
      scopeSlug: string,
      type: ChallengeTypeView = movingXo(),
    ) =>
      policy
        .evaluate({
          item: { ...item, scopeId: `scope-${scopeSlug}` },
          scope: puzzleScope(scopeSlug),
          challengeTypes: typeMap(type),
        })
        .blockers.map((problem) => problem.code);

    const matchItem = (acceptedAnswers: string[]) =>
      puzzleItem({
        answerPayload: { mode: ChallengeAnswerMode.MATCH, acceptedAnswers },
      });

    const matchType = movingXo();

    describe('the six forward Scopes', () => {
      // The three definitionally visual Scopes say the image *is* the puzzle, so
      // they are the same multiple-choice item plus a resolved asset.
      it.each([
        ['observation-illusions', resolvedImage],
        ['assembly-rotation', resolvedImage],
        ['paths-motion', resolvedImage],
        ['wordplay-letters', undefined],
        ['numbers-estimation', undefined],
        ['spot-the-error', undefined],
      ])('accepts a multiple-choice puzzle on %s', (scopeSlug, media) => {
        expect(judge(puzzleItem({ media }), scopeSlug)).toEqual([]);
      });

      it('accepts a short single-word match answer', () => {
        // One short Arabic word is the whole safe surface for typing under
        // fifteen seconds. Anything longer has more than one defensible phrasing.
        expect(
          judge(matchItem(['مثلث']), 'wordplay-letters', matchType),
        ).toEqual([]);
      });

      it('needs no alias for a spelling the normalizer already folds', () => {
        // `normalizeAnswer` folds a leading ال, the alef family, ة/ه, ى/ي and
        // diacritics, so المثلث *is* مثلث. Listing both is not generosity, it is
        // one answer written twice — and the existing duplicate check says so.
        expect(
          judge(matchItem(['مثلث', 'المثلث']), 'wordplay-letters', matchType),
        ).toEqual(['DUPLICATE_ACCEPTED_ANSWER']);
      });

      it('rejects content parked on a retired Scope', () => {
        // The nine legacy Puzzles Scopes are retired; the twenty-one local smoke
        // fixtures sit on them and must never be promoted.
        expect(judge(puzzleItem(), 'general-knowledge')).toContain(
          'MOVING_XO_SCOPE_NOT_FORWARD',
        );
        expect(judge(puzzleItem(), 'visual-puzzles')).toContain(
          'MOVING_XO_SCOPE_NOT_FORWARD',
        );
      });
    });

    describe('answer modes', () => {
      it('refuses a mode the fifteen-second phone cannot answer in', () => {
        // Runtime recovery rejects this defensively, but READY is the proper
        // authoring boundary and must refuse it before launch inventory counts it.
        expect(
          judge(
            puzzleItem({
              answerPayload: {
                mode: ChallengeAnswerMode.CLOSEST,
                correctValue: 7,
              },
            }),
            'numbers-estimation',
            movingXo(),
          ),
        ).toContain('MOVING_XO_ANSWER_MODE_UNSUPPORTED');
      });

      it('refuses a vote payload even when the challenge would resolve it', () => {
        expect(
          judge(
            puzzleItem({
              answerPayload: {
                mode: ChallengeAnswerMode.VOTE,
                consensusRule: VoteConsensusRule.EXACT,
                options: [
                  { id: 'a', label: { ar: 'أ' } },
                  { id: 'b', label: { ar: 'ب' } },
                ],
              },
            }),
            'spot-the-error',
            movingXo(),
          ),
        ).toContain('MOVING_XO_ANSWER_MODE_UNSUPPORTED');
      });

      it.each([['25'], ['٢٥'], ['٧ سنوات'], ['90 درجة']])(
        'refuses the typed numeric answer %s',
        (answer) => {
          // The shared Arabic normalizer folds letters, not digits: ٧ and 7 stay
          // different strings, so a correct answer typed on the other keyboard
          // loses the turn. Numbers belong in multiple_choice.
          expect(
            judge(matchItem([answer]), 'numbers-estimation', matchType),
          ).toContain('MOVING_XO_MATCH_ANSWER_NUMERIC');
        },
      );

      it('names the offending answers rather than just failing', () => {
        const report = policy.evaluate({
          item: {
            ...matchItem(['سبعة', '7']),
            scopeId: 'scope-numbers-estimation',
          },
          scope: puzzleScope('numbers-estimation'),
          challengeTypes: typeMap(matchType),
        });
        const numeric = report.blockers.find(
          (problem) => problem.code === 'MOVING_XO_MATCH_ANSWER_NUMERIC',
        );
        expect(numeric?.details).toMatchObject({ acceptedAnswers: ['7'] });
      });

      it('leaves a multiple-choice numeric answer alone', () => {
        // Tapping a number is unambiguous; only typing one is not.
        expect(
          judge(
            puzzleItem({
              answerPayload: multipleChoicePayload({
                options: [
                  { id: 'seven', label: { ar: '٧' } },
                  { id: 'eight', label: { ar: '٨' } },
                ],
                correctOptionId: 'seven',
              }),
            }),
            'numbers-estimation',
          ),
        ).toEqual([]);
      });
    });

    describe('media on the definitionally visual Scopes', () => {
      it.each(['observation-illusions', 'assembly-rotation', 'paths-motion'])(
        '%s needs a resolved asset, not an intention',
        (scopeSlug) => {
          expect(judge(puzzleItem(), scopeSlug)).toContain(
            'PUZZLE_SCOPE_REQUIRES_MEDIA',
          );
          expect(
            judge(
              puzzleItem({
                media: { type: ContentMediaType.IMAGE, assets: [] },
              }),
              scopeSlug,
            ),
          ).toContain('PUZZLE_SCOPE_REQUIRES_MEDIA');
          expect(
            judge(
              puzzleItem({
                media: { type: ContentMediaType.NONE, assets: [] },
              }),
              scopeSlug,
            ),
          ).toContain('PUZZLE_SCOPE_REQUIRES_MEDIA');
        },
      );

      it.each([
        [ContentMediaType.IMAGE, 'puzzle.png'],
        [ContentMediaType.AUDIO, 'puzzle.mp3'],
        [ContentMediaType.VIDEO, 'puzzle.mp4'],
      ])(
        'accepts %s where the Scope only demands a resolved asset',
        (type, filename) => {
          // Characterization only: the current contract checks for a resolved
          // asset URL, not an image-only media type.
          expect(
            judge(
              puzzleItem({
                media: {
                  type,
                  assets: [{ url: `https://cdn.akwaan.test/${filename}` }],
                },
              }),
              'paths-motion',
            ),
          ).toEqual([]);
        },
      );

      it.each(['wordplay-letters', 'numbers-estimation', 'spot-the-error'])(
        '%s is text-native or mixed and is never blocked for media',
        (scopeSlug) => {
          // No Puzzle Family identifier is persisted, so the mixed Scopes' media
          // rule is review-enforced by design. A machine rule here would fail
          // honest text puzzles.
          expect(judge(puzzleItem(), scopeSlug)).not.toContain(
            'PUZZLE_SCOPE_REQUIRES_MEDIA',
          );
        },
      );
    });

    describe('blast radius', () => {
      it('says nothing about an item no Moving XO challenge references', () => {
        // Same retired Scope, same missing media — but an RYO item, so none of
        // this applies. Puzzles rules must not leak into other Worlds.
        const codes = policy
          .evaluate({
            item: contentItem({ scopeId: 'scope-world-cup' }),
            scope: scope(),
            challengeTypes: typeMap(
              challengeType({
                id: 'challenge-ryo',
                slug: 'read-your-opponent',
              }),
            ),
          })
          .blockers.map((problem) => problem.code);
        expect(codes.filter((code) => code.startsWith('MOVING_XO_'))).toEqual(
          [],
        );
        expect(codes).not.toContain('PUZZLE_SCOPE_REQUIRES_MEDIA');
      });

      it('leaves ركّبها untouched', () => {
        // Moving XO is not a renamed Rakkibha. Both are Signature mechanics that
        // read a generic answerPayload, and each keeps its own validator.
        const codes = policy
          .evaluate({
            item: puzzleItem({
              compatibleChallengeTypeIds: ['challenge-rakkibha'],
            }),
            scope: puzzleScope('general-knowledge'),
            challengeTypes: typeMap(
              challengeType({
                id: 'challenge-rakkibha',
                slug: RAKKIBHA_SLUG,
                family: ChallengeFamily.SIGNATURE,
                answerMode: ChallengeAnswerMode.MULTIPLE_CHOICE,
              }),
            ),
          })
          .blockers.map((problem) => problem.code);
        expect(codes.filter((code) => code.startsWith('MOVING_XO_'))).toEqual(
          [],
        );
      });

      it('reports rather than throws, so a draft can still be saved', () => {
        // Authoring is iterative: an author parks a text-first puzzle in draft
        // and comes back when the asset lands. Only READY asserts on blockers.
        const report = policy.evaluate({
          item: {
            ...puzzleItem({ status: ContentItemStatus.DRAFT }),
            scopeId: 'scope-paths-motion',
          },
          scope: puzzleScope('paths-motion'),
          challengeTypes: typeMap(movingXo()),
        });
        expect(report.blockers.map((problem) => problem.code)).toContain(
          'PUZZLE_SCOPE_REQUIRES_MEDIA',
        );
        expect(report.readiness).toBe('not_ready');
      });
    });
  });

  describe('خمّن المخفي animals (D-138)', () => {
    const qassa = typeMap(
      challengeType({
        id: 'challenge-qassa',
        slug: 'qassa-athar',
        answerMode: ChallengeAnswerMode.MATCH,
      }),
    );
    const animal = (mechanicPayload: unknown) =>
      contentItem({
        compatibleChallengeTypeIds: ['challenge-qassa'],
        prompt: { ar: 'قط الرمال' },
        answerPayload: {
          mode: ChallengeAnswerMode.MATCH,
          acceptedAnswers: ['قط الرمال'],
        },
        mechanicPayload,
      } as Partial<ContentItemView>);
    const values = {
      class: 'mammal',
      diet: 'carnivore',
      habitat: 'desert',
      weightKg: 2.5,
      legs: 4,
    };

    it('accepts one value per column', () => {
      expect(
        codes({
          item: animal({
            variant: 'qassa-athar-animal',
            animalId: 'sand-cat',
            values,
          }),
          challengeTypes: qassa,
        }),
      ).not.toContain('QASSA_ATHAR_PAYLOAD_INVALID');
    });

    it('blocks an animal with a missing or unknown value', () => {
      expect(
        codes({
          item: animal({
            variant: 'qassa-athar-animal',
            animalId: 'sand-cat',
            values: { ...values, habitat: 'moon' },
          }),
          challengeTypes: qassa,
        }),
      ).toContain('QASSA_ATHAR_PAYLOAD_INVALID');
      expect(
        codes({ item: animal(undefined), challengeTypes: qassa }),
      ).toContain('QASSA_ATHAR_PAYLOAD_INVALID');
    });

    it('says nothing about an item no خمّن المخفي challenge references', () => {
      expect(codes()).not.toContain('QASSA_ATHAR_PAYLOAD_INVALID');
    });
  });
});
