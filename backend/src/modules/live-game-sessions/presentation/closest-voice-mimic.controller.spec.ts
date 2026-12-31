import { NotFoundException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Request, Response } from 'express';
import { ParticipantCredentialService } from '../application/participant-credential.service';
import { SubmitGameplayCommand } from '../application/submit-gameplay-command.use-case';
import {
  VOICE_MIMIC_CLIP_MAX_BYTES,
  VoiceMimicClipStore,
} from '../application/voice-mimic-clip.store';
import { VoiceMimicJudgingService } from '../application/voice-mimic-judging.service';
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
  const judging = { start: jest.fn() };
  const clips = new VoiceMimicClipStore();
  const submitCommand = {
    execute: jest
      .fn()
      .mockResolvedValue({ sessionId: 'session-1', revision: 4 }),
  } as unknown as SubmitGameplayCommand;
  const participantCredentials = {
    authenticate: jest.fn(),
  } as unknown as ParticipantCredentialService;
  const jwt = {
    verifyAsync: jest.fn(),
  } as unknown as JwtService;

  const viewerLinks = { authenticate: jest.fn() };

  const controller = new ClosestVoiceMimicController(
    runtimes,
    sessions,
    { now: () => now },
    judging as unknown as VoiceMimicJudgingService,
    clips,
    submitCommand,
    participantCredentials,
    jwt,
    viewerLinks as never,
  );

  return {
    controller,
    sessions,
    runtimes,
    judging,
    clips,
    submitCommand,
    participantCredentials,
    jwt,
    viewerLinks,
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

  const takeOf = (text: string, extra: Record<string, unknown> = {}) => ({
    roundId: 'round-1',
    audioBase64: Buffer.from(text).toString('base64'),
    mimeType: 'audio/webm;codecs=opus',
    assignmentSequence: 1,
    ...extra,
  });
  const commandsOf = (submitCommand: SubmitGameplayCommand) =>
    (submitCommand.execute as jest.Mock).mock.calls.map(
      ([input, provenance]) => ({ ...input, provenance }),
    );

  /** Silent 16 kHz mono 16-bit WAV of the given length. */
  const wavOf = (seconds: number): Buffer => {
    const data = Buffer.alloc(Math.round(seconds * 16000) * 2);
    const head = Buffer.alloc(44);
    head.write('RIFF', 0, 'ascii');
    head.writeUInt32LE(36 + data.length, 4);
    head.write('WAVEfmt ', 8, 'ascii');
    head.writeUInt32LE(16, 16);
    head.writeUInt16LE(1, 20);
    head.writeUInt16LE(1, 22);
    head.writeUInt32LE(16000, 24);
    head.writeUInt32LE(32000, 28);
    head.writeUInt16LE(2, 32);
    head.writeUInt16LE(16, 34);
    head.write('data', 36, 'ascii');
    head.writeUInt32LE(data.length, 40);
    return Buffer.concat([head, data]);
  };

  it('reads how long a take plays from the audio, not from what the phone says', async () => {
    const { controller, submitCommand } = makeFixture();
    await controller.submitVoiceMimic(
      'session-1',
      {
        roundId: 'round-1',
        audioBase64: wavOf(2.5).toString('base64'),
        mimeType: 'audio/wav',
        durationMs: 9000,
      },
      { actor: actorA1 },
    );
    expect(commandsOf(submitCommand)[0].payload.voiceSeconds).toBe(2.5);
  });

  it('sends no length when neither the audio nor the phone gives one', async () => {
    const { controller, submitCommand } = makeFixture();
    await controller.submitVoiceMimic('session-1', takeOf('webm-bytes'), {
      actor: actorA1,
    });
    expect(commandsOf(submitCommand)[0].payload).not.toHaveProperty(
      'voiceSeconds',
    );
  });

  it('keeps the take, ends the turn, starts the judge and answers without a score', async () => {
    const { controller, judging, clips, submitCommand } = makeFixture();
    const order: string[] = [];
    (submitCommand.execute as jest.Mock).mockImplementation(async () => {
      order.push('turn-ended');
      return { sessionId: 'session-1', revision: 4 };
    });
    judging.start.mockImplementation(() => order.push('judging-started'));

    const response = await controller.submitVoiceMimic(
      'session-1',
      takeOf('recorded-voice-audio-bytes', { durationMs: 3400 }),
      { actor: actorA1 },
    );

    expect(order).toEqual(['turn-ended', 'judging-started']);
    expect(response).toEqual({
      received: true,
      snapshot: { sessionId: 'session-1', revision: 4 },
    });
    const [command] = commandsOf(submitCommand);
    expect(command).toMatchObject({
      sessionId: 'session-1',
      roundId: 'round-1',
      actor: actorA1,
      commandType: 'receive-voice-take',
      expectedSessionRevision: 3,
      expectedRuntimeRevision: 7,
      provenance: { serverOwned: true },
    });
    const clipId = command.payload.voiceClipId as string;
    expect(command.payload).toEqual({
      voiceClipId: clipId,
      assignmentSequence: 1,
      // Not a WAV this can read, so the phone's own measure stands.
      voiceSeconds: 3.4,
    });
    expect(clips.get('session-1', clipId)?.buffer.toString()).toBe(
      'recorded-voice-audio-bytes',
    );
    expect(judging.start).toHaveBeenCalledWith({
      sessionId: 'session-1',
      roundId: 'round-1',
      itemId: 'item-voice',
      teamId: 'team-a',
      clipId,
      take: {
        buffer: Buffer.from('recorded-voice-audio-bytes'),
        mimeType: 'audio/webm;codecs=opus',
      },
      brief: {
        referenceAudioUrl: '/uploads/ref-commentator.mp3',
        clipKind: 'speech',
        promptAr: 'قلّد صوت المعلّق!',
        targetTranscript: 'جووول عالمي!',
      },
      durationMs: 3400,
    });
  });

  it('keeps nothing and judges nothing when the take is refused', async () => {
    const { controller, judging, clips, submitCommand } = makeFixture();
    let clipId = '';
    (submitCommand.execute as jest.Mock).mockImplementation(
      async (input: { payload: { voiceClipId: string } }) => {
        clipId = input.payload.voiceClipId;
        throw new LiveSessionDomainError('MODE_COMMAND_UNAVAILABLE', 'late');
      },
    );

    await expect(
      controller.submitVoiceMimic('session-1', takeOf('late'), {
        actor: actorA1,
      }),
    ).rejects.toMatchObject({ code: 'MODE_COMMAND_UNAVAILABLE' });

    expect(clipId).not.toBe('');
    expect(clips.get('session-1', clipId)).toBeNull();
    expect(judging.start).not.toHaveBeenCalled();
  });

  it('answers a take sent twice without judging it again', async () => {
    const { controller, judging, submitCommand, runtimeExtras } = makeFixture();
    runtimeExtras.submittedByJson = JSON.stringify({ 'team-a': 'p-a1' });
    runtimeExtras.voicePendingJson = JSON.stringify({ 'team-a': 'clip-1' });
    // The turn has passed: the player no longer holds the assignment.
    runtimeExtras.teamActionJson = serializeTeamActionAssignments(
      createTeamActionAssignmentState([
        { teamId: 'team-a', order: ['p-a1', 'p-a2'], cursor: 1 },
        { teamId: 'team-b', order: ['p-b1'], cursor: 0 },
      ]),
    );

    await expect(
      controller.submitVoiceMimic('session-1', takeOf('again'), {
        actor: actorA1,
      }),
    ).resolves.toEqual({ received: true });

    expect(submitCommand.execute).not.toHaveBeenCalled();
    expect(judging.start).not.toHaveBeenCalled();
  });

  it.each([
    ['a skip', { roundId: 'round-1', skip: true, assignmentSequence: 1 }],
    [
      'an empty take',
      { roundId: 'round-1', audioBase64: '  ', assignmentSequence: 1 },
    ],
  ])('scores %s 0 without the judge', async (_name, body) => {
    const { controller, judging, submitCommand } = makeFixture();

    const response = await controller.submitVoiceMimic('session-1', body, {
      actor: actorA1,
    });

    expect(judging.start).not.toHaveBeenCalled();
    expect(response).toEqual({
      received: true,
      snapshot: { sessionId: 'session-1', revision: 4 },
    });
    expect(commandsOf(submitCommand)).toEqual([
      expect.objectContaining({
        commandType: 'submit-estimate',
        provenance: { serverOwned: true },
        payload: {
          value: 0,
          assignmentSequence: 1,
          voiceCommentAr: 'ما سجّل محاولة هالمرة!',
          voiceJudgeSource: 'dsp-fallback',
        },
      }),
    ]);
  });

  it.each([
    [
      'a player who is not the assigned one',
      {},
      takeOf('audio'),
      actorA2,
      'CLOSEST_NOT_ASSIGNED_PARTICIPANT',
    ],
    [
      'a take over the size limit',
      {},
      takeOf('', {
        audioBase64: Buffer.alloc(VOICE_MIMIC_CLIP_MAX_BYTES + 10, 5).toString(
          'base64',
        ),
      }),
      actorA1,
      'VOICE_MIMIC_AUDIO_TOO_LARGE',
    ],
    [
      'an item that is not a voice question',
      { sliderMode: 'numeric-range' as const },
      takeOf('audio'),
      actorA1,
      'VOICE_MIMIC_NOT_ACTIVE',
    ],
    [
      'an item that is already revealed',
      { phase: 'revealed' },
      takeOf('audio'),
      actorA1,
      'MODE_COMMAND_UNAVAILABLE',
    ],
    [
      'a take for another round',
      {},
      takeOf('audio', { roundId: 'round-0' }),
      actorA1,
      'GAMEPLAY_ROUND_MISMATCH',
    ],
  ])(
    'refuses %s before spending a judge call',
    async (_name, overrides, body, actor, code) => {
      const { controller, judging, submitCommand } = makeFixture(overrides);

      await expect(
        controller.submitVoiceMimic('session-1', body, { actor }),
      ).rejects.toMatchObject({ code });

      expect(judging.start).not.toHaveBeenCalled();
      expect(submitCommand.execute).not.toHaveBeenCalled();
    },
  );

  it('tries again when a verdict for the other team commits at the same moment', async () => {
    const { controller, judging, submitCommand } = makeFixture();
    const stale = () =>
      new LiveSessionDomainError('STALE_RUNTIME_REVISION', 'stale');
    (submitCommand.execute as jest.Mock)
      .mockRejectedValueOnce(stale())
      .mockRejectedValueOnce(stale())
      .mockResolvedValueOnce({ sessionId: 'session-1', revision: 5 });

    const response = await controller.submitVoiceMimic(
      'session-1',
      takeOf('voice'),
      { actor: actorA1 },
    );

    expect(submitCommand.execute).toHaveBeenCalledTimes(3);
    expect(response.received).toBe(true);
    expect(judging.start).toHaveBeenCalledTimes(1);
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

    it('plays a take on a copy of the TV, of its own room only', async () => {
      const f = makeFixture();
      const buffer = Buffer.from('take');
      const id = f.clips.save({
        sessionId: 'session-1',
        teamId: 'team-a',
        buffer,
        mimeType: 'audio/wav',
      });
      const token = `Bearer view_${'a'.repeat(32)}`;
      f.viewerLinks.authenticate.mockResolvedValue({
        kind: 'viewer',
        sessionId: 'session-1',
      });
      const { res, getBody } = makeRes();
      await f.controller.getVoiceMimicClip(
        'session-1',
        id,
        { headers: { authorization: token } } as never,
        res,
      );
      expect(getBody()).toEqual(buffer);

      f.viewerLinks.authenticate.mockResolvedValue({
        kind: 'viewer',
        sessionId: 'another-session',
      });
      await expect(
        f.controller.getVoiceMimicClip(
          'session-1',
          id,
          { headers: { authorization: token } } as never,
          makeRes().res,
        ),
      ).rejects.toThrow();
      expect(f.jwt.verifyAsync).not.toHaveBeenCalled();
    });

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
