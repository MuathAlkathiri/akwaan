import { ArgumentMetadata, ValidationPipe } from '@nestjs/common';
import { SubmitGameplaySocketCommandDto } from './gameplay-runtime.dto';

/**
 * The client sends every gameplay command with the interaction revision it saw
 * (`live-session-provider.tsx`). The gateway validates with
 * `forbidNonWhitelisted`, so the field must be declared, or a command sent
 * while the round still holds an interaction — اقرأ خصمك's held reveal, where
 * «السؤال اللي بعده» is pressed — is refused before it reaches the server.
 */
describe('SubmitGameplaySocketCommandDto', () => {
  const pipe = new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  });
  const meta: ArgumentMetadata = {
    type: 'body',
    metatype: SubmitGameplaySocketCommandDto,
  };
  const body = {
    sessionId: '7a1f0b1a-0f3a-4c0e-9a2b-2f1d8c7b4e55',
    roundId: '8b2f0b1a-0f3a-4c0e-9a2b-2f1d8c7b4e56',
    commandId: '9c3f0b1a-0f3a-4c0e-9a2b-2f1d8c7b4e57',
    expectedSessionRevision: 4,
    expectedRuntimeRevision: 3,
    clientTimestamp: '2026-12-18T00:00:00.000Z',
    commandType: 'advance-ryo-item',
    payload: {},
  };

  it('accepts the advance the phone sends during the held reveal', async () => {
    await expect(
      pipe.transform({ ...body, expectedInteractionRevision: 8 }, meta),
    ).resolves.toBeInstanceOf(SubmitGameplaySocketCommandDto);
  });

  it('still refuses an undeclared field', async () => {
    await expect(
      pipe.transform({ ...body, forcePresentationActivation: true }, meta),
    ).rejects.toThrow();
  });
});
