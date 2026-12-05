import { ArgumentMetadata, ValidationPipe } from '@nestjs/common';
import { TEAM_NAME_MAX_LENGTH } from '../domain/team-names';
import { RenameTeamDto } from './live-game-session.dto';

/**
 * The domain owns the team-name rule and counts code points. The wire must not
 * refuse a name first in its own words (an English message): an
 * over-long name has to reach the session and come back as INVALID_TEAM_NAME.
 */
describe('RenameTeamDto', () => {
  // The exact configuration `configureApiApplication` and the gateway both use.
  const pipe = new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  });
  const meta: ArgumentMetadata = {
    type: 'body',
    metatype: RenameTeamDto as ArgumentMetadata['metatype'],
  };
  const body = (name: string) => ({
    commandId: '7a1f0b1a-0f3a-4c0e-9a2b-2f1d8c7b4e55',
    expectedRevision: 3,
    name,
  });

  it('lets an over-long name through for the domain to refuse', async () => {
    // One more code point than allowed, each two UTF-16 units long.
    const emoji = '🦁'.repeat(TEAM_NAME_MAX_LENGTH + 1);
    await expect(pipe.transform(body(emoji), meta)).resolves.toMatchObject({
      name: emoji,
    });
    // Padding and invisible characters the domain strips are not counted
    // against the name either.
    const padded = `${' '.repeat(12)}${'أ'.repeat(TEAM_NAME_MAX_LENGTH)}\u200B\u200F${' '.repeat(12)}`;
    await expect(pipe.transform(body(padded), meta)).resolves.toMatchObject({
      name: padded,
    });
  });

  it('still refuses a body that is not a name at all', async () => {
    await expect(
      pipe.transform(body('x'.repeat(10_000)), meta),
    ).rejects.toThrow();
    await expect(
      pipe.transform({ ...body('x'), name: 42 }, meta),
    ).rejects.toThrow();
  });
});
