import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { GUARDS_METADATA } from '@nestjs/common/constants';
import { ROLES_KEY } from '../../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { MEDIA_FETCH_ACTOR } from '../domain/media-fetch-actor';
import { UserRole } from '../../users/schemas/user.schema';
import {
  ContentEngineMediaFetchController,
  ContentEngineMediaFetchLinkController,
} from './content-engine-media-fetch.controller';
import { MediaFetchGuard } from './media-fetch.guard';
import { ContentEngineReviewController } from './content-engine-review.controller';
import {
  CandidateMediaAttachDto,
  CandidateMediaReviewDto,
  CandidateMediaRightsAcknowledgementDto,
  InboxCardsQueryDto,
  PreparedClipChooseDto,
  PreparedClipsDoneDto,
  PreparedClipUploadDto,
} from './content-engine-review.dto';

describe('ContentEngineReviewController authorization', () => {
  it('requires authenticated Admin access for every review route', () => {
    expect(
      Reflect.getMetadata(ROLES_KEY, ContentEngineReviewController),
    ).toEqual([UserRole.ADMIN]);
    expect(
      Reflect.getMetadata(GUARDS_METADATA, ContentEngineReviewController),
    ).toEqual([JwtAuthGuard, RolesGuard]);
  });

  it('opens to the fetch service the six routes it needs, and no other', () => {
    expect(
      Reflect.getMetadata(GUARDS_METADATA, ContentEngineMediaFetchController),
    ).toEqual([MediaFetchGuard]);
    expect(
      Object.getOwnPropertyNames(ContentEngineMediaFetchController.prototype)
        .filter((name) => name !== 'constructor')
        .sort(),
    ).toEqual([
      'attachMedia',
      'attachPreparedClip',
      'finishVoicePreparation',
      'pendingMediaFetches',
      'pendingVoicePreparations',
      'reportMediaFetchFailure',
    ]);
  });

  it('leaves the link itself to an Admin', () => {
    expect(
      Reflect.getMetadata(ROLES_KEY, ContentEngineMediaFetchLinkController),
    ).toEqual([UserRole.ADMIN]);
    expect(
      Reflect.getMetadata(
        GUARDS_METADATA,
        ContentEngineMediaFetchLinkController,
      ),
    ).toEqual([JwtAuthGuard, RolesGuard]);
  });

  it('tells the service only that its call was taken', async () => {
    const detail = { draft: 'a question nobody has published' };
    const controller = new ContentEngineMediaFetchController({
      reportFetchFailure: async () => detail,
    } as never);
    const answerTo = (user: unknown) =>
      controller.reportMediaFetchFailure('c', 's', {} as never, user as never);
    await expect(answerTo(MEDIA_FETCH_ACTOR)).resolves.toEqual({
      data: { ok: true },
    });
    await expect(answerTo({ id: 'admin-1' })).resolves.toEqual({
      data: detail,
    });
  });
});

describe('ContentEngineReviewController media-review contract (§30.22 Phase 3A)', () => {
  // Built the same way the contract generator reflects controllers: real route
  // and DTO metadata, documentation-only providers, no database or storage.
  const documentFor = async () => {
    const { Test } = await import('@nestjs/testing');
    const { DocumentBuilder, SwaggerModule } = await import('@nestjs/swagger');
    const { ContentEngineReviewService } =
      await import('../application/content-engine-review.service');
    const { CandidateMediaReviewService } =
      await import('../application/candidate-media-review.service');
    const moduleRef = await Test.createTestingModule({
      controllers: [
        ContentEngineReviewController,
        ContentEngineMediaFetchController,
      ],
      providers: [
        { provide: ContentEngineReviewService, useValue: {} },
        { provide: CandidateMediaReviewService, useValue: {} },
      ],
    })
      .overrideGuard(MediaFetchGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(RolesGuard)
      .useValue({ canActivate: () => true })
      .compile();
    const app = moduleRef.createNestApplication();
    await app.init();
    const document = SwaggerModule.createDocument(
      app,
      new DocumentBuilder().build(),
    );
    await app.close();
    return document;
  };

  const base = '/admin/content-engine/candidates/{candidateId}/media/{slotKey}';

  it('exposes exactly the eight media actions as POST routes with both path parameters', async () => {
    const document = await documentFor();
    const mediaPaths = Object.keys(document.paths).filter((path) =>
      path.includes('/media/'),
    );
    expect(mediaPaths.sort()).toEqual(
      [
        `${base}/asset`,
        `${base}/fetch-failure`,
        `${base}/prepared-clips`,
        `${base}/prepared-clips/choose`,
        `${base}/prepared-clips/done`,
        `${base}/review`,
        `${base}/rights-acknowledgement`,
        `${base}/suggestion`,
      ].sort(),
    );
    for (const path of mediaPaths) {
      const operation = document.paths[path];
      expect(Object.keys(operation)).toEqual(['post']);
      expect(
        (operation.post!.parameters as Array<{ name: string; in: string }>)
          .filter((parameter) => parameter.in === 'path')
          .map((parameter) => parameter.name)
          .sort(),
      ).toEqual(['candidateId', 'slotKey']);
    }
  });

  it('accepts JSON for review and acknowledgment, and multipart only for the asset upload', async () => {
    const document = await documentFor();
    const contentTypes = (path: string) =>
      Object.keys(
        (
          document.paths[path].post!.requestBody as {
            content: Record<string, unknown>;
          }
        ).content,
      );
    expect(contentTypes(`${base}/asset`)).toEqual(['multipart/form-data']);
    expect(contentTypes(`${base}/review`)).toEqual(['application/json']);
    expect(contentTypes(`${base}/fetch-failure`)).toEqual(['application/json']);
    expect(contentTypes(`${base}/rights-acknowledgement`)).toEqual([
      'application/json',
    ]);
  });

  it('takes prepared clips as multipart, and their done/choose as JSON', async () => {
    const document = await documentFor();
    const contentTypes = (path: string) =>
      Object.keys(
        (
          document.paths[path].post!.requestBody as {
            content: Record<string, unknown>;
          }
        ).content,
      );
    expect(contentTypes(`${base}/prepared-clips`)).toEqual([
      'multipart/form-data',
    ]);
    expect(contentTypes(`${base}/prepared-clips/done`)).toEqual([
      'application/json',
    ]);
    expect(contentTypes(`${base}/prepared-clips/choose`)).toEqual([
      'application/json',
    ]);
    expect(
      Object.keys(
        document.paths['/admin/content-engine/pending-voice-preparations'],
      ),
    ).toEqual(['get']);
  });
});

/**
 * The Review Studio DTOs are validated, not Swagger-annotated (the Content
 * Engine sits outside the generated OpenAPI contract), so their types are
 * checked through the exact global ValidationPipe the application installs.
 */
describe('media-review DTOs under the global ValidationPipe', () => {
  const pipe = new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  });
  const run = (metatype: new () => object, value: unknown) =>
    pipe.transform(value, { type: 'body', metatype });

  it('types CandidateMediaReviewDto', async () => {
    await expect(
      run(CandidateMediaReviewDto, {
        expectedMediaReviewRevision: 2,
        status: 'rejected',
        reasonCode: 'WRONG_SUBJECT',
        explanation: '  not the right person  ',
      }),
    ).resolves.toMatchObject({
      expectedMediaReviewRevision: 2,
      status: 'rejected',
      explanation: 'not the right person',
    });
    for (const invalid of [
      { status: 'approved' },
      { expectedMediaReviewRevision: -1, status: 'approved' },
      { expectedMediaReviewRevision: 1, status: 'pending' },
      {
        expectedMediaReviewRevision: 1,
        status: 'approved',
        reasonCode: 'NOPE',
      },
      { expectedMediaReviewRevision: 1, status: 'approved', slotKey: 'hero' },
    ]) {
      await expect(
        run(CandidateMediaReviewDto, invalid),
      ).rejects.toBeInstanceOf(BadRequestException);
    }
  });

  it('types CandidateMediaRightsAcknowledgementDto', async () => {
    await expect(
      run(CandidateMediaRightsAcknowledgementDto, {
        expectedMediaReviewRevision: 0,
        note: ' agency confirming ',
      }),
    ).resolves.toMatchObject({ note: 'agency confirming' });
    for (const invalid of [
      { expectedMediaReviewRevision: 0, note: '   ' },
      { expectedMediaReviewRevision: 0 },
      { expectedMediaReviewRevision: 0, note: 'n', rightsStatus: 'CLEARED' },
    ]) {
      await expect(
        run(CandidateMediaRightsAcknowledgementDto, invalid),
      ).rejects.toBeInstanceOf(BadRequestException);
    }
  });

  it('types CandidateMediaAttachDto, coercing the multipart revision and refusing any URL', async () => {
    await expect(
      run(CandidateMediaAttachDto, { expectedMediaReviewRevision: '3' }),
    ).resolves.toEqual(
      expect.objectContaining({ expectedMediaReviewRevision: 3 }),
    );
    for (const invalid of [
      { expectedMediaReviewRevision: 'x' },
      { expectedMediaReviewRevision: '1', url: 'https://evil.example/x.png' },
      { expectedMediaReviewRevision: '1', altText: 'answer' },
    ]) {
      await expect(
        run(CandidateMediaAttachDto, invalid),
      ).rejects.toBeInstanceOf(BadRequestException);
    }
  });

  it('types PreparedClipUploadDto, coercing multipart numbers', async () => {
    await expect(
      run(PreparedClipUploadDto, {
        expectedMediaReviewRevision: '4',
        derivedFromUrl: 'https://www.youtube.com/watch?v=aaaaaaaaaa1',
        startSeconds: '12.4',
        seconds: '8',
        rank: '1',
        transcript: ' Boy! ',
      }),
    ).resolves.toMatchObject({
      expectedMediaReviewRevision: 4,
      startSeconds: 12.4,
      seconds: 8,
      rank: 1,
      transcript: 'Boy!',
    });
    for (const invalid of [
      {
        expectedMediaReviewRevision: '4',
        startSeconds: '1',
        seconds: '8',
        rank: '0',
      },
      {
        expectedMediaReviewRevision: '4',
        derivedFromUrl: 'u',
        startSeconds: '-1',
        seconds: '8',
        rank: '0',
      },
      {
        expectedMediaReviewRevision: '4',
        derivedFromUrl: 'u',
        startSeconds: '1',
        seconds: '8',
        rank: 'x',
      },
    ]) {
      await expect(run(PreparedClipUploadDto, invalid)).rejects.toBeInstanceOf(
        BadRequestException,
      );
    }
  });

  it('types PreparedClipsDoneDto and PreparedClipChooseDto', async () => {
    await expect(
      run(PreparedClipsDoneDto, {
        expectedMediaReviewRevision: 4,
        notes: [{ videoId: 'aaaaaaaaaa1', note: 'ما لقيت كلام' }],
      }),
    ).resolves.toMatchObject({ notes: [{ note: 'ما لقيت كلام' }] });
    await expect(
      run(PreparedClipsDoneDto, {
        expectedMediaReviewRevision: 4,
        notes: [{ videoId: 'a', note: 'n', extra: 1 }],
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      run(PreparedClipChooseDto, {
        expectedMediaReviewRevision: 4,
        audioUrl: '/uploads/x.mp3',
      }),
    ).resolves.toMatchObject({ audioUrl: '/uploads/x.mp3' });
    await expect(
      run(PreparedClipChooseDto, { expectedMediaReviewRevision: 4 }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});

describe('ContentEngineReviewController inbox', () => {
  const pipe = new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  });
  const cards = (ids?: string) =>
    pipe.transform(ids === undefined ? {} : { ids }, {
      type: 'query',
      metatype: InboxCardsQueryDto,
    }) as Promise<InboxCardsQueryDto>;

  it('delegates the queue and the cards', async () => {
    const review = {
      inbox: jest.fn(async () => ({ entries: [], counts: {} })),
      inboxCards: jest.fn(async () => ['card']),
    };
    const controller = new ContentEngineReviewController(
      review as never,
      {} as never,
    );
    const query = { worldKey: 'animals', mechanicKey: 'closest' };
    expect(await controller.inbox(query)).toMatchObject({
      data: { entries: [] },
    });
    expect(review.inbox).toHaveBeenCalledWith(query);
    expect(await controller.inboxCards(await cards('a, b,'))).toMatchObject({
      data: ['card'],
    });
    expect(review.inboxCards).toHaveBeenCalledWith(['a', 'b']);
  });

  it('asks for 1 to 20 cards', async () => {
    const many = (count: number) =>
      Array.from({ length: count }, (_, index) => `c${index}`).join(',');
    expect((await cards(many(20))).ids).toHaveLength(20);
    await expect(cards(many(21))).rejects.toThrow(BadRequestException);
    await expect(cards('')).rejects.toThrow(BadRequestException);
    await expect(cards()).rejects.toThrow(BadRequestException);
  });

  it('is routed before the single-candidate route', () => {
    const methods = Object.getOwnPropertyNames(
      ContentEngineReviewController.prototype,
    );
    expect(methods.indexOf('inbox')).toBeGreaterThan(-1);
    expect(methods.indexOf('inbox')).toBeLessThan(methods.indexOf('detail'));
    expect(methods.indexOf('inboxCards')).toBeLessThan(
      methods.indexOf('detail'),
    );
  });
});
