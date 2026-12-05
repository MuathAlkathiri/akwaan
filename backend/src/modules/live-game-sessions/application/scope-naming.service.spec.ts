import { ScopeNamingService } from './scope-naming.service';

/**
 * A live session carries no World — a Match spans several — so the badge's
 * names cannot depend on one. Each item's own Scope is the source.
 */
describe('ScopeNamingService', () => {
  const naming = (failing = false) =>
    new ScopeNamingService(
      {
        findByIds: (ids: string[]) =>
          failing
            ? Promise.reject(new Error('down'))
            : Promise.resolve(
                ids.map((id) => ({
                  _id: id,
                  scopeId: id.startsWith('re') ? 'scope-re' : 'scope-fifa',
                })),
              ),
      } as never,
      {
        findByIds: (ids: string[]) =>
          Promise.resolve(
            ids.map((id) => ({
              _id: id,
              name: id === 'scope-re' ? 'ريزدنت إيفل' : 'فيفا',
            })),
          ),
      } as never,
    );

  it('names each item from its own Scope, with no World given', async () => {
    await expect(naming().nameByItemId(['re-1', 'fifa-1'])).resolves.toEqual({
      're-1': 'ريزدنت إيفل',
      'fifa-1': 'فيفا',
    });
  });

  it('costs a badge, never a launch, when the lookup fails', async () => {
    await expect(naming(true).nameByItemId(['re-1'])).resolves.toEqual({});
  });

  it('names nothing for no items', async () => {
    await expect(naming().nameByItemId([])).resolves.toEqual({});
  });
});
