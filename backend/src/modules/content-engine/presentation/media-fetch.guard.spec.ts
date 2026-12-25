import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { MEDIA_FETCH_ACTOR } from '../domain/media-fetch-actor';
import { MediaFetchGuard } from './media-fetch.guard';

const TOKEN = `akf_${'a'.repeat(43)}`;

const run = async (
  authorization: string | undefined,
  options: { accepts?: boolean; jwt?: unknown; method?: string } = {},
) => {
  const link = {
    accepts: jest.fn(async () => options.accepts ?? false),
    seen: jest.fn(async () => undefined),
    refused: jest.fn(async () => undefined),
  };
  const guard = new MediaFetchGuard(link as never);
  const request: Record<string, unknown> = {
    method: options.method ?? 'GET',
    headers: authorization ? { authorization } : {},
  };
  const jwt = jest.spyOn(guard, 'signedIn').mockImplementation(async () => {
    if (!options.jwt) throw new UnauthorizedException();
    request.user = options.jwt;
  });
  const result = guard
    .canActivate({
      switchToHttp: () => ({ getRequest: () => request }),
    } as never)
    .then(
      () => 'in',
      (error: unknown) => error,
    );
  return { result: await result, link, request, jwt };
};

describe('MediaFetchGuard', () => {
  it('lets the linked service in as itself, not as an Admin', async () => {
    const { result, request, link, jwt } = await run(`Bearer ${TOKEN}`, {
      accepts: true,
    });
    expect(result).toBe('in');
    expect(request.user).toBe(MEDIA_FETCH_ACTOR);
    expect(MEDIA_FETCH_ACTOR.role).not.toBe('admin');
    expect(link.seen).toHaveBeenCalled();
    expect(jwt).not.toHaveBeenCalled();
  });

  it('refuses an unknown service token and remembers that it did', async () => {
    const { result, link } = await run(`Bearer ${TOKEN}`);
    expect(result).toBeInstanceOf(UnauthorizedException);
    expect(link.refused).toHaveBeenCalled();
  });

  it('still takes a signed-in Admin, and nobody else', async () => {
    const admin = await run('Bearer jwt', { jwt: { role: 'admin' } });
    expect(admin.result).toBe('in');
    expect(admin.link.seen).toHaveBeenCalled();
    const user = await run('Bearer jwt', { jwt: { role: 'user' } });
    expect(user.result).toBeInstanceOf(ForbiddenException);
  });

  it('does not take an Admin upload for a check-in', async () => {
    const { link } = await run('Bearer jwt', {
      jwt: { role: 'admin' },
      method: 'POST',
    });
    expect(link.seen).not.toHaveBeenCalled();
  });

  it('notices an expired sign-in, but not a visitor with none', async () => {
    const expired = await run('Bearer old');
    expect(expired.result).toBeInstanceOf(UnauthorizedException);
    expect(expired.link.refused).toHaveBeenCalled();
    const visitor = await run(undefined);
    expect(visitor.result).toBeInstanceOf(UnauthorizedException);
    expect(visitor.link.refused).not.toHaveBeenCalled();
  });
});
