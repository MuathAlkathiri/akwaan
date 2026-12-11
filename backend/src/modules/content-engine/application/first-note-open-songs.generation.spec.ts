import { ConfigService } from '@nestjs/config';
import { CandidateMediaSlot } from '../domain/candidate-media-plan';
import { audioIntentOf } from '../domain/candidate-media-intent';
import { firstNoteSongsOf } from '../domain/first-note-songs';
import {
  CandidateGeneratorService,
  FIRST_NOTE_OPEN_CANDIDATE_SCHEMA,
} from './candidate-generator.service';
import { CandidateMediaEnrichmentService } from './candidate-media-enrichment.service';
import { DeterministicScreenService } from './deterministic-screen.service';

/**
 * من أول نغمة once a pinned Scope's songs run out: the model names the song,
 * the store is never searched, and the reviewer picks the recording.
 */

const scope = firstNoteSongsOf('zaman-al-tayyibin')!;

const authored = (over: Record<string, unknown> = {}) => ({
  concept: 'من أشهر ما غنّت',
  songTitle: 'Ughniya Tajribiya',
  songTitleAr: 'أغنية تجريبية',
  artist: 'Fannana Tajribiya',
  artistAr: 'فنانة تجريبية',
  releaseYear: 1974,
  clueKind: 'artist',
  contextualClue: 'فنانة تجريبية',
  acceptedAnswers: ['أغنية تجريبية'],
  factualClaims: ['أغنية تجريبية لفنانة تجريبية'],
  ...over,
});

const parse = (items: unknown[], usedEntityIds: string[] = []) =>
  new CandidateGeneratorService(
    {} as never,
    {} as never,
    {} as never,
    { get: () => undefined } as unknown as ConfigService,
  ).parse(JSON.stringify({ candidates: items }), items.length, 'match', {
    mechanicKey: 'first-note',
    openSongs: { scopeKey: 'zaman-al-tayyibin', scope, usedEntityIds },
  });

const blockers = (candidate: ReturnType<typeof parse>[number]) => {
  const service = new DeterministicScreenService({
    get: () => undefined,
  } as unknown as ConfigService);
  service.beginBatch();
  return service
    .screen(candidate.draft, candidate.authoring as never, {
      mechanicKey: 'first-note',
    })
    .findings.filter((finding) => finding.severity === 'blocking')
    .map((finding) => finding.code);
};

describe('من أول نغمة — songs the model names', () => {
  it('ties the song to the Scope and keeps the store out of it', () => {
    const [candidate] = parse([authored()]);
    expect(candidate.draft.metadata).toEqual({
      entityId: 'first-note:song:zaman-al-tayyibin:اغنيه-تجريبيه',
    });
    const intent = audioIntentOf(candidate.authoring, 'song-audio')!;
    expect(intent).toMatchObject({
      songPreview: true,
      skipStore: true,
      openingClipSeconds: 15,
      subjectAr: 'أغنية تجريبية - فنانة تجريبية',
    });
    expect(intent.minReleaseYear).toBeUndefined();
    expect(intent.avoidSungTitles).toEqual(
      expect.arrayContaining(['أغنية تجريبية', 'Ughniya Tajribiya']),
    );
    // A classic is not held to the recent-songs floor.
    expect(blockers(candidate)).toEqual([]);
  });

  it('holds back a song already asked, without failing the batch', () => {
    const used = ['first-note:song:zaman-al-tayyibin:اغنيه-تجريبيه'];
    const [candidate] = parse([authored()], used);
    expect(blockers(candidate)).toContain('FIRST_NOTE_SONG_NOT_IN_CATALOG');
  });

  it('holds back a pinned song that was already asked under its pin', () => {
    const pin = scope.songs[0];
    const [candidate] = parse(
      [authored({ songTitleAr: pin.titleAr, acceptedAnswers: [pin.titleAr] })],
      [`itunes:track:${pin.trackId}`],
    );
    expect(blockers(candidate)).toContain('FIRST_NOTE_SONG_NOT_IN_CATALOG');
  });

  it('holds back the second song of one singer, and a song after the era', () => {
    const [first, second, late] = parse([
      authored(),
      authored({
        songTitle: 'Thaniya',
        songTitleAr: 'ثانية',
        acceptedAnswers: ['ثانية'],
      }),
      authored({
        songTitle: 'Haditha',
        songTitleAr: 'حديثة',
        artistAr: 'فنان آخر',
        artist: 'Other',
        releaseYear: 2012,
        acceptedAnswers: ['حديثة'],
      }),
    ]);
    expect(blockers(first)).toEqual([]);
    expect(blockers(second)).toContain('FIRST_NOTE_SONG_NOT_IN_CATALOG');
    expect(blockers(late)).toContain('FIRST_NOTE_SONG_NOT_IN_CATALOG');
  });

  it('asks for the original year, with no recent floor', () => {
    const description = (
      FIRST_NOTE_OPEN_CANDIDATE_SCHEMA as {
        properties: {
          candidates: {
            items: { properties: { releaseYear: { description: string } } };
          };
        };
      }
    ).properties.candidates.items.properties.releaseYear.description;
    expect(description).toContain('FIRST released');
    expect(description).not.toContain('or later');
  });

  it('offers YouTube results and never searches the store', async () => {
    const [candidate] = parse([authored()]);
    const songPreviews = {
      searchSongs: jest.fn(),
      fetchPreviewBytes: jest.fn(),
    };
    const youtube = {
      search: jest.fn(async () => [
        {
          id: 'officialoff',
          title: 'أغنية تجريبية',
          channel: 'Rotana',
          seconds: 300,
        },
      ]),
    };
    const service = new CandidateMediaEnrichmentService(
      {
        discover: jest.fn(),
        isAvailable: () => false,
        hasFallback: () => false,
      } as never,
      { ingestRemote: jest.fn() } as never,
      undefined,
      undefined,
      undefined,
      undefined,
      { isAvailable: () => true } as never,
      { ingestBytes: jest.fn() } as never,
      songPreviews as never,
      { isAvailable: () => true, toMp3: jest.fn(), cutMp3: jest.fn() } as never,
      youtube as never,
    );
    const outcome = await service.enrich({
      mechanicKey: 'first-note',
      scopeKey: 'zaman-al-tayyibin',
      authoring: candidate.authoring,
      mediaPlan: [
        {
          slotKey: 'song-audio',
          purpose: 'gameplay',
          required: true,
          status: 'planned',
        },
      ],
      check: {
        jobId: 'job-1',
        candidateId: 'cand-1',
        question: 'q',
        acceptedAnswers: [],
      },
    });
    expect(songPreviews.searchSongs).not.toHaveBeenCalled();
    expect(youtube.search).toHaveBeenCalledWith(
      'أغنية تجريبية فنانة تجريبية',
      8,
    );
    const [slot] = outcome.set.mediaPlan as CandidateMediaSlot[];
    expect(slot.failureReason).toBe('AUDIO_PICK_REQUIRED');
    expect(slot.suggestions).toHaveLength(1);
  });
});
