import { NotFoundException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Request, Response } from 'express';
import { ParticipantCredentialService } from '../application/participant-credential.service';
import { SubmitGameplayCommand } from '../application/submit-gameplay-command.use-case';
import {
  VOICE_MIMIC_CLIP_MAX_BYTES,
  VoiceMimicClipStore,
} from '../application/voice-mimic-clip.store';
import {
  VoiceMimicJudgeService,
  VoiceMimicJudgeUnavailableError,
} from '../application/voice-mimic-judge.service';
import {
  CLOSEST_MODE_KEY,
  closestAnswerAction,
} from '../domain/closest-gameplay.plugin';
import { GameplayRuntimeRepository } from '../domain/gameplay-runtime.repository';
import { LiveGameSessionRepository } from '../domain/live-game-session.repository';
import {
  LiveSessionDomainError,
  LiveSessionForbiddenError,
} from '../domain/live-session.errors';
import {
  assignNextTeamAction,
  createTeamActionAssignmentState,
  serializeTeamActionAssignments,
} from '../domain/team-action-assignment';
import { ClosestVoiceMimicController } from './closest-voice-mimic.controller';

function makeFixture(overrides?: {
  phase?: string;
  sliderMode?: 'voice-mimic' | 'numeric-range';
  answers?: Record<string, number>;
  controllerActorId?: string;
}) {
  const now = new Date('2026-01-01T00:00:05.000Z');
  let assignments = createTeamActionAssignmentState([
    { teamId: 'team-a', order: ['p-a1', 'p-a2'], cursor: 0 },
    { teamId: 'team-b', order: ['p-b1'], cursor: 0 },
  ]);
  assignments = assignNextTeamAction(assignments, {
    teamId: 'team-a',
    action: closestAnswerAction('team-a'),
    participants: [
      { participantId: 'p-a1', teamId: 'team-a', connected: true },
    ],
    now: new Date('2026-01-01T00:00:00.000Z'),
  }).state;
  assignments = assignNextTeamAction(assignments, {
    teamId: 'team-b',
    action: closestAnswerAction('team-b'),
    participants: [
      { participantId: 'p-b1', teamId: 'team-b', connected: true },
    ],
    now: new Date('2026-01-01T00:00:00.000Z'),
  }).state;

  const slider =
    overrides?.sliderMode === 'numeric-range'
      ? { mode: 'numeric-range', min: 0, max: 100 }
      : {
          mode: 'voice-mimic',
          min: 0,
          max: 100,
          step: 1,
          clipKind: 'speech',
          maxRecordSeconds: 8,
          targetTranscript: 'جووول عالمي!',
        };

  const session = {
    id: 'session-1',
    revision: 3,
    controllerActorId: overrides?.controllerActorId ?? 'host-1',
    serialize: () => ({
      id: 'session-1',
      controllerActorId: overrides?.controllerActorId ?? 'host-1',
      participants: [
        {
          id: 'p-a1',
          teamId: 'team-a',
          role: 'team-player',
          connectionStatus: 'connected',
        },
        {
          id: 'p-a2',
          teamId: 'team-a',
          role: 'team-player',
          connectionStatus: 'connected',
        },
        {
          id: 'p-b1',
          teamId: 'team-b',
          role: 'team-player',
          connectionStatus: 'connected',
        },
      ],
    }),
  };

  // Extra runtime fields a test fills in after the fixture is built.
  const runtimeExtras: Record<string, unknown> = {};
  const runtime = {
    id: 'runtime-1',
    revision: 7,
    modeKey: CLOSEST_MODE_KEY,
    serialize: () => ({
      id: 'runtime-1',
      sessionId: 'session-1',
      modeKey: CLOSEST_MODE_KEY,
      activeRound: { id: 'round-1', status: 'active' },
      runtimeState: {
        itemsJson: JSON.stringify([
          {
            id: 'item-voice',
            prompt: { ar: 'قلّد صوت المعلّق!' },
            media: {
              type: 'audio',
              assets: [{ url: '/uploads/ref-commentator.mp3' }],
            },
            correctValue: 100,
            slider,
          },
          { id: 'item-2', prompt: 'كم؟', correctValue: 50 },
          { id: 'item-3', prompt: 'كم؟', correctValue: 30 },
        ]),
        teamIdsJson: JSON.stringify(['team-a', 'team-b']),
        currentItemIndex: 0,
        phase: overrides?.phase ?? 'collecting',
        answersJson: JSON.stringify(overrides?.answers ?? {}),
        resultsJson: '[]',
        teamActionJson: serializeTeamActionAssignments(assignments),
        deadlineAt: '2026-01-01T00:00:20.000Z',
        ...runtimeExtras,
      },
    }),
  };

  const sessions = {
    findById: jest.fn().mockResolvedValue(session),
  } as unknown as LiveGameSessionRepository;
  const runtimes = {
    findBySessionId: jest.fn().mockResolvedValue(runtime),
  } as unknown as GameplayRuntimeRepository;
  const judge = {
    judge: jest.fn().mockResolvedValue({
      score: 86,
      commentAr: 'أداء خرافي! جبت النبرة صح!',
      source: 'ai',
    }),
    compareTakes: jest.fn().mockResolvedValue(null),
  } as unknown as VoiceMimicJudgeService;
  const clips = new VoiceMimicClipStore();
  const submitCommand = {
    execute: jest.fn().mockResolvedValue({ sessionId: 'session-1', revision: 4 }),
  } as unknown as SubmitGameplayCommand;
  const participantCredentials = {
    authenticate: jest.fn(),
  } as unknown as ParticipantCredentialService;
  const jwt = {
    verifyAsync: jest.fn(),
  } as unknown as JwtService;

  const controller = new ClosestVoiceMimicController(
    runtimes,
    sessions,
    { now: () => now },
    judge,
    clips,
    submitCommand,
    participantCredentials,
    jwt,
  );

  return {
    controller,
    sessions,
    runtimes,
    judge,
    clips,
    submitCommand,
    participantCredentials,
    jwt,
    runtimeExtras,
  };
}

describe('ClosestVoiceMimicController', () => {
  const actorA1 = {
    kind: 'participant' as const,
    actorId: 'participant:p-a1',
    sessionId: 'session-1',
    participantId: 'p-a1',
    role: 'team-player' as const,
    credentialVersion: 1,
  };

  const actorA2 = {
    kind: 'participant' as const,
    actorId: 'participant:p-a2',
    sessionId: 'session-1',
    participantId: 'p-a2',
    role: 'team-player' as const,
    credentialVersion: 1,
  };

  it('judges audio, stores clip ephemerally, submits submit-estimate, and returns result', async () => {
    const { controller, judge, clips, submitCommand } = makeFixture();
    const audioBytes = Buffer.from('recorded-voice-audio-bytes');

    const response = await controller.submitVoiceMimic(
      'session-1',
      {
        roundId: 'round-1',
        audioBase64: audioBytes.toString('base64'),
        mimeType: 'audio/webm;codecs=opus',
        durationMs: 3400,
        assignmentSequence: 1,
      },
      { actor: actorA1 },
    );

    expect(judge.judge).toHaveBeenCalledWith(
      expect.objectContaining({
        referenceAudioUrl: '/uploads/ref-commentator.mp3',
        attemptMimeType: 'audio/webm;codecs=opus',
        clipKind: 'speech',
        promptAr: 'قلّد صوت المعلّق!',
        targetTranscript: 'جووول عالمي!',
        attemptDurationMs: 3400,
      }),
    );
    expect(response.score).toBe(86);
    expect(response.commentAr).toBe('أداء خرافي! جبت النبرة صح!');
    expect(response.judgeSource).toBe('ai');
    expect(typeof response.clipId).toBe('string');
    expect(clips.get('session-1', response.clipId!)?.buffer.equals(audioBytes)).toBe(
      true,
    );
    expect(submitCommand.execute).toHaveBeenCalledWith(
      expect.objectContaining({
        sessionId: 'session-1',
        roundId: 'round-1',
        actor: actorA1,
        commandType: 'submit-estimate',
        expectedSessionRevision: 3,
        expectedRuntimeRevision: 7,
        payload: {
          value: 86,
          assignmentSequence: 1,
          voiceClipId: response.clipId,
          voiceCommentAr: 'أداء خرافي! جبت النبرة صح!',
          voiceJudgeSource: 'ai',
        },
      }),
    );
  });

  describe('head-to-head with the take already in', () => {
    const rivalBytes = Buffer.from('team-b-take');
    const send = (controller: ClosestVoiceMimicController) =>
      controller.submitVoiceMimic(
        'session-1',
        {
          roundId: 'round-1',
          audioBase64: Buffer.from('team-a-take').toString('base64'),
          mimeType: 'audio/wav',
          assignmentSequence: 1,
        },
        { actor: actorA1 },
      );
    const withRival = (judgeSource: 'ai' | 'dsp-fallback', rivalScore = 90) => {
      const fixture = makeFixture({ answers: { 'team-b': rivalScore } });
      const clipId = fixture.clips.save({
        sessionId: 'session-1',
        teamId: 'team-b',
        buffer: rivalBytes,
        mimeType: 'audio/wav',
      });
      fixture.runtimeExtras.voiceMetaJson = JSON.stringify({
        'team-b': { clipId, commentAr: 'تعليق الفريق الثاني', judgeSource },
      });
      return fixture;
    };

    it('lifts this take past the rival when the side-by-side listen prefers it, keeping its comment', async () => {
      const { controller, judge, submitCommand } = withRival('ai');
      (judge.compareTakes as jest.Mock).mockResolvedValueOnce('second');

      const response = await send(controller);

      expect(judge.compareTakes).toHaveBeenCalledWith(
        expect.objectContaining({
          referenceAudioUrl: '/uploads/ref-commentator.mp3',
          first: { buffer: rivalBytes, mimeType: 'audio/wav' },
          second: expect.objectContaining({ mimeType: 'audio/wav' }),
        }),
      );
      expect(response.score).toBe(91);
      expect(response.commentAr).toBe('أداء خرافي! جبت النبرة صح!');
      expect(submitCommand.execute).toHaveBeenCalledWith(
        expect.objectContaining({
          commandType: 'submit-estimate',
          payload: expect.objectContaining({
            value: 91,
            voiceCommentAr: 'أداء خرافي! جبت النبرة صح!',
          }),
        }),
      );
    });

    it('keeps the independent score when the listen is unsure', async () => {
      const { controller } = withRival('ai');
      const response = await send(controller);
      expect(response.score).toBe(86);
    });

    it('does not compare against a take the model never heard', async () => {
      const { controller, judge } = withRival('dsp-fallback', 0);
      const response = await send(controller);
      expect(judge.compareTakes).not.toHaveBeenCalled();
      expect(response.score).toBe(86);
    });

    it('does not compare the first take of an item', async () => {
      const { controller, judge } = makeFixture();
      await send(controller);
      expect(judge.compareTakes).not.toHaveBeenCalled();
    });
  });

  it('submits score 0 without invoking AI judge when skip is true or audio is empty', async () => {
    const { controller, judge, submitCommand } = makeFixture();

    const response = await controller.submitVoiceMimic(
      'session-1',
      { roundId: 'round-1', skip: true, assignmentSequence: 1 },
      { actor: actorA1 },
    );

    expect(judge.judge).not.toHaveBeenCalled();
    expect(response).toMatchObject({
      score: 0,
      commentAr: 'ما سجّل محاولة هالمرة!',
      judgeSource: 'dsp-fallback',
      clipId: null,
    });
    expect(submitCommand.execute).toHaveBeenCalledWith(
      expect.objectContaining({
        commandType: 'submit-estimate',
        payload: {
          value: 0,
          assignmentSequence: 1,
          voiceCommentAr: 'ما سجّل محاولة هالمرة!',
          voiceJudgeSource: 'dsp-fallback',
        },
      }),
    );
  });

  it('blocks unauthorized / unassigned participants BEFORE calling AI judge', async () => {
    const { controller, judge, submitCommand } = makeFixture();

    await expect(
      controller.submitVoiceMimic(
        'session-1',
        {
          roundId: 'round-1',
          audioBase64: Buffer.from('audio').toString('base64'),
        },
        { actor: actorA2 },
      ),
    ).rejects.toMatchObject({ code: 'CLOSEST_NOT_ASSIGNED_PARTICIPANT' });

    expect(judge.judge).not.toHaveBeenCalled();
    expect(submitCommand.execute).not.toHaveBeenCalled();
  });

  it('rejects audio exceeding 350 KB BEFORE calling AI judge', async () => {
    const { controller, judge } = makeFixture();
    const oversized = Buffer.alloc(VOICE_MIMIC_CLIP_MAX_BYTES + 10, 5);

    await expect(
      controller.submitVoiceMimic(
        'session-1',
        {
          roundId: 'round-1',
          audioBase64: oversized.toString('base64'),
        },
        { actor: actorA1 },
      ),
    ).rejects.toMatchObject({ code: 'VOICE_MIMIC_AUDIO_TOO_LARGE' });

    expect(judge.judge).not.toHaveBeenCalled();
  });

  it('rejects non-voice-mimic items BEFORE calling AI judge', async () => {
    const { controller, judge } = makeFixture({ sliderMode: 'numeric-range' });

    await expect(
      controller.submitVoiceMimic(
        'session-1',
        {
          roundId: 'round-1',
          audioBase64: Buffer.from('audio').toString('base64'),
        },
        { actor: actorA1 },
      ),
    ).rejects.toMatchObject({ code: 'VOICE_MIMIC_NOT_ACTIVE' });

    expect(judge.judge).not.toHaveBeenCalled();
  });

  it('retries once on STALE_RUNTIME_REVISION if opponent committed while judging', async () => {
    const { controller, submitCommand } = makeFixture();
    (submitCommand.execute as jest.Mock)
      // receive-voice-take
      .mockResolvedValueOnce({ sessionId: 'session-1', revision: 4 })
      .mockRejectedValueOnce(
        new LiveSessionDomainError('STALE_RUNTIME_REVISION', 'stale'),
      )
      .mockResolvedValueOnce({ sessionId: 'session-1', revision: 5 });

    const response = await controller.submitVoiceMimic(
      'session-1',
      {
        roundId: 'round-1',
        audioBase64: Buffer.from('voice').toString('base64'),
      },
      { actor: actorA1 },
    );

    expect(submitCommand.execute).toHaveBeenCalledTimes(3);
    expect(response.score).toBe(86);
  });

  it('stops the clock before judging, and gives the time back if the judge fails', async () => {
    const { controller, judge, submitCommand } = makeFixture();
    const order: string[] = [];
    (submitCommand.execute as jest.Mock).mockImplementation(
      async (input: { commandType: string }) => {
        order.push(input.commandType);
        return { sessionId: 'session-1', revision: 4 };
      },
    );
    (judge.judge as jest.Mock).mockImplementationOnce(async () => {
      order.push('judge');
      throw new VoiceMimicJudgeUnavailableError();
    });

    await expect(
      controller.submitVoiceMimic(
        'session-1',
        {
          roundId: 'round-1',
          audioBase64: Buffer.from('voice').toString('base64'),
        },
        { actor: actorA1 },
      ),
    ).rejects.toMatchObject({ code: 'VOICE_MIMIC_JUDGE_UNAVAILABLE' });
    expect(order).toEqual([
      'receive-voice-take',
      'judge',
      'release-voice-take',
    ]);
  });

  describe('GET voice-mimic-clips/:clipId', () => {
    const makeRes = () => {
      const headers: Record<string, string> = {};
      let sentBody: unknown;
      const res = {
        setHeader: jest.fn((k: string, v: string) => {
          headers[k] = v;
        }),
        send: jest.fn((body: unknown) => {
          sentBody = body;
        }),
      } as unknown as Response;
      return { res, headers, getBody: () => sentBody };
    };

    it('streams raw audio with Cache-Control: no-store to an authenticated session participant', async () => {
      const { controller, clips, participantCredentials } = makeFixture();
      const audio = Buffer.from('clip-bytes-participant');
      const clipId = clips.save({
        sessionId: 'session-1',
        teamId: 'team-a',
        buffer: audio,
        mimeType: 'audio/webm',
      });
      (participantCredentials.authenticate as jest.Mock).mockResolvedValue(
        actorA1,
      );

      const { res, headers, getBody } = makeRes();
      await controller.getVoiceMimicClip(
        'session-1',
        clipId,
        { headers: { authorization: 'Bearer participant-token' } } as Request,
        res,
      );

      expect(headers['Content-Type']).toBe('audio/webm');
      expect(headers['Cache-Control']).toBe('no-store');
      expect(Buffer.isBuffer(getBody())).toBe(true);
      expect((getBody() as Buffer).equals(audio)).toBe(true);
    });

    it('streams raw audio to the session Host authenticated by JWT', async () => {
      const { controller, clips, participantCredentials, jwt } = makeFixture();
      const audio = Buffer.from('clip-bytes-host');
      const clipId = clips.save({
        sessionId: 'session-1',
        teamId: 'team-a',
        buffer: audio,
        mimeType: 'audio/ogg',
      });
      (participantCredentials.authenticate as jest.Mock).mockRejectedValue(
        new Error('not a participant token'),
      );
      (jwt.verifyAsync as jest.Mock).mockResolvedValue({ sub: 'host-1' });

      const { res, headers, getBody } = makeRes();
      await controller.getVoiceMimicClip(
        'session-1',
        clipId,
        { headers: { authorization: 'Bearer host-jwt' } } as Request,
        res,
      );

      expect(headers['Content-Type']).toBe('audio/ogg');
      expect(headers['Cache-Control']).toBe('no-store');
      expect((getBody() as Buffer).equals(audio)).toBe(true);
    });

    it('forbids tokens belonging to another session or non-controller users', async () => {
      const { controller, clips, participantCredentials, jwt } = makeFixture();
      const clipId = clips.save({
        sessionId: 'session-1',
        teamId: 'team-a',
        buffer: Buffer.from('secret'),
        mimeType: 'audio/webm',
      });

      // Participant from another session
      (participantCredentials.authenticate as jest.Mock).mockResolvedValue({
        ...actorA1,
        sessionId: 'other-session',
      });
      (jwt.verifyAsync as jest.Mock).mockRejectedValue(new Error('bad jwt'));
      const { res } = makeRes();
      await expect(
        controller.getVoiceMimicClip(
          'session-1',
          clipId,
          { headers: { authorization: 'Bearer other-participant' } } as Request,
          res,
        ),
      ).rejects.toBeInstanceOf(LiveSessionForbiddenError);

      // Different JWT user (not controllerActorId)
      (participantCredentials.authenticate as jest.Mock).mockRejectedValue(
        new Error('not participant'),
      );
      (jwt.verifyAsync as jest.Mock).mockResolvedValue({ sub: 'stranger-99' });
      await expect(
        controller.getVoiceMimicClip(
          'session-1',
          clipId,
          { headers: { authorization: 'Bearer stranger-jwt' } } as Request,
          res,
        ),
      ).rejects.toBeInstanceOf(LiveSessionForbiddenError);
    });

    it('returns 404 NotFoundException when clip is missing or expired', async () => {
      const { controller, participantCredentials } = makeFixture();
      (participantCredentials.authenticate as jest.Mock).mockResolvedValue(
        actorA1,
      );
      const { res } = makeRes();

      await expect(
        controller.getVoiceMimicClip(
          'session-1',
          'missing-clip-id',
          { headers: { authorization: 'Bearer participant-token' } } as Request,
          res,
        ),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });
});
