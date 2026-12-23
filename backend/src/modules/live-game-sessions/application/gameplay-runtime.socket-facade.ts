import { Injectable } from '@nestjs/common';
import {
  CancelGameplayRound,
  CancelGameplayRuntime,
  CompleteGameplayRound,
  CompleteGameplayRuntime,
  CreateGameplayRound,
  PauseGameplayRound,
  PresentationReady,
  ResumeGameplayRound,
  StartGameplayRound,
  StartGameplayRuntime,
} from './gameplay-runtime.lifecycle';
import { GetGameplayRuntime } from './gameplay-runtime.queries';
import { LiveSessionActor } from './live-session-actor';
import { ProbeBombAnswer } from './probe-bomb-answer.use-case';
import { SaveRyoChoice } from './save-ryo-choice.use-case';
import { SubmitGameplayCommand } from './submit-gameplay-command.use-case';
import {
  BombProbeSocketDto,
  RyoChoiceSocketDto,
  CompleteGameplayRoundSocketDto,
  GameplayRoundSocketMutationDto,
  GameplaySocketMutationDto,
  SubmitGameplaySocketCommandDto,
} from '../presentation/gameplay-runtime.dto';

@Injectable()
export class GameplayRuntimeSocketFacade {
  constructor(
    private readonly getRuntime: GetGameplayRuntime,
    private readonly startRuntime: StartGameplayRuntime,
    private readonly createRound: CreateGameplayRound,
    private readonly startRound: StartGameplayRound,
    private readonly pauseRound: PauseGameplayRound,
    private readonly resumeRound: ResumeGameplayRound,
    private readonly completeRound: CompleteGameplayRound,
    private readonly cancelRound: CancelGameplayRound,
    private readonly command: SubmitGameplayCommand,
    private readonly completeRuntime: CompleteGameplayRuntime,
    private readonly cancelRuntime: CancelGameplayRuntime,
    private readonly presentationReadyAck: PresentationReady,
    private readonly bombProbe: ProbeBombAnswer,
    private readonly ryoChoice: SaveRyoChoice,
  ) {}

  snapshot(actor: LiveSessionActor, sessionId: string) {
    return this.getRuntime.execute(sessionId, actor);
  }
  start(actor: LiveSessionActor, body: GameplaySocketMutationDto) {
    return this.startRuntime.execute({ ...body, actor });
  }
  create(
    actor: LiveSessionActor,
    body: GameplaySocketMutationDto & {
      activeTeamId?: string;
      activeParticipantId?: string;
    },
  ) {
    return this.createRound.execute({ ...body, actor });
  }
  startRoundCommand(
    actor: LiveSessionActor,
    body: GameplayRoundSocketMutationDto,
  ) {
    return this.startRound.execute({ ...body, actor });
  }
  pause(actor: LiveSessionActor, body: GameplayRoundSocketMutationDto) {
    return this.pauseRound.execute({ ...body, actor });
  }
  resume(actor: LiveSessionActor, body: GameplayRoundSocketMutationDto) {
    return this.resumeRound.execute({ ...body, actor });
  }
  completeRoundCommand(
    actor: LiveSessionActor,
    body: CompleteGameplayRoundSocketDto,
  ) {
    return this.completeRound.execute({ ...body, actor });
  }
  cancelRoundCommand(
    actor: LiveSessionActor,
    body: GameplayRoundSocketMutationDto,
  ) {
    return this.cancelRound.execute({ ...body, actor });
  }
  submit(actor: LiveSessionActor, body: SubmitGameplaySocketCommandDto) {
    return this.command.execute({ ...body, actor });
  }
  /** A Bomb reading still being spoken; a miss changes nothing. */
  probeBombAnswer(actor: LiveSessionActor, body: BombProbeSocketDto) {
    return this.bombProbe.execute({ ...body, actor });
  }
  /** اقرأ خصمك: a pick only its owner may know about. Tells nobody. */
  saveRyoChoice(actor: LiveSessionActor, body: RyoChoiceSocketDto) {
    return this.ryoChoice.execute({
      sessionId: body.sessionId,
      actor,
      itemIndex: body.itemIndex,
      choice: body.decision
        ? { kind: 'read', decision: body.decision }
        : { kind: 'answer', optionId: body.optionId ?? '' },
    });
  }
  complete(actor: LiveSessionActor, body: GameplaySocketMutationDto) {
    return this.completeRuntime.execute({ ...body, actor });
  }
  cancel(actor: LiveSessionActor, body: GameplaySocketMutationDto) {
    return this.cancelRuntime.execute({ ...body, actor });
  }
  /**
   * Fair-start acknowledgement over a socket. `connectionId` is the
   * server-observed `client.id`, required to satisfy the multi-surface contract;
   * it binds the ack to the exact connection so a disconnect can withdraw it.
   */
  presentationReady(
    actor: LiveSessionActor,
    body: GameplaySocketMutationDto,
    connectionId: string,
  ) {
    return this.presentationReadyAck.execute({ ...body, actor, connectionId });
  }
}
