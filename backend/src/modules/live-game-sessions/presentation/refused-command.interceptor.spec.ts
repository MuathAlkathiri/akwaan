import { ConflictException } from '@nestjs/common';
import { firstValueFrom, Observable, of, throwError } from 'rxjs';
import { RefusedCommandInterceptor } from './refused-command.interceptor';

function run(
  request: { method: string; params: Record<string, string> },
  outcome: Observable<unknown>,
) {
  const observers = { notifyCommandRefused: jest.fn() };
  const result = firstValueFrom(
    new RefusedCommandInterceptor(observers as never).intercept(
      { switchToHttp: () => ({ getRequest: () => request }) } as never,
      { handle: () => outcome },
    ),
  );
  return { observers, result };
}
const command = { method: 'POST', params: { sessionId: 's1' } };

describe('RefusedCommandInterceptor', () => {
  it('reports the code of a refused command and lets the error through', async () => {
    const error = Object.assign(new Error('no'), { code: 'MATCH_NOT_READY' });
    const { observers, result } = run(
      command,
      throwError(() => error),
    );
    await expect(result).rejects.toBe(error);
    expect(observers.notifyCommandRefused).toHaveBeenCalledWith({
      sessionId: 's1',
      code: 'MATCH_NOT_READY',
    });
  });

  it('reads the code of an HTTP exception from its body', async () => {
    const { observers, result } = run(
      command,
      throwError(() => new ConflictException({ code: 'FULL' })),
    );
    await expect(result).rejects.toBeInstanceOf(ConflictException);
    expect(observers.notifyCommandRefused).toHaveBeenCalledWith({
      sessionId: 's1',
      code: 'FULL',
    });
  });

  it('says nothing about a success, a read, or a route with no room', async () => {
    const ok = run(command, of('done'));
    await expect(ok.result).resolves.toBe('done');
    expect(ok.observers.notifyCommandRefused).not.toHaveBeenCalled();
    for (const request of [
      { ...command, method: 'GET' },
      { ...command, params: {} },
    ]) {
      const failed = run(
        request,
        throwError(() => new Error('x')),
      );
      await expect(failed.result).rejects.toThrow('x');
      expect(failed.observers.notifyCommandRefused).not.toHaveBeenCalled();
    }
  });
});
