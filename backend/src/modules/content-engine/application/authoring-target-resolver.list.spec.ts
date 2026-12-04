import { WorldContentStatus } from '../../world-content/domain/world-content.constants';
import {
  CANONICAL_SCOPE_ALIASES,
  resolveScopeInList,
  resolveWorldInList,
} from './authoring-target-resolver';

const world = (
  _id: string,
  slug: string,
  name = slug,
  status: string = WorldContentStatus.ACTIVE,
) => ({ _id, slug, name, status });

describe('resolveWorldInList / resolveScopeInList', () => {
  it('prefers a direct slug', () => {
    const worlds = [world('w1', 'music'), world('w2', 'celebrities')];
    expect(resolveWorldInList(worlds, 'music')?._id).toBe('w1');
  });

  it('reaches an aliased slug and an aliased name', () => {
    expect(
      resolveWorldInList([world('w1', 'world-1785615381449')], 'anime')?._id,
    ).toBe('w1');
    expect(
      resolveWorldInList([world('w1', 'x-1', 'عالم الأنمي')], 'anime')?._id,
    ).toBe('w1');
  });

  it('prefers the one active record when two match', () => {
    const worlds = [
      world('w1', 'test', 'كرة', WorldContentStatus.ARCHIVED),
      world('w2', 'football'),
    ];
    // A direct slug wins outright, as in resolveCanonicalWorld.
    expect(resolveWorldInList(worlds, 'football')?._id).toBe('w2');
    const aliasesOnly = [
      world('w1', 'test', 'كرة', WorldContentStatus.ARCHIVED),
      world('w2', 'كرة قدم'),
    ];
    expect(resolveWorldInList(aliasesOnly, 'football')?._id).toBe('w2');
  });

  it('leaves two active matches unresolved', () => {
    const worlds = [world('w1', 'test'), world('w2', 'كرة قدم')];
    expect(resolveWorldInList(worlds, 'football')).toBeNull();
  });

  it('resolves GTA and Overwatch to their own runtime Scopes', () => {
    // `scope-1785881026837` is «Overwatch» on staging and production; GTA has
    // its own Scope with slug `gta` (owner, 2026-12-04).
    const scopes = [
      world('s-gta', 'gta', 'GTA'),
      world('s-ow', 'scope-1785881026837', 'Overwatch'),
    ];
    expect(resolveScopeInList(scopes, 'gta')?._id).toBe('s-gta');
    expect(resolveScopeInList(scopes, 'overwatch')?._id).toBe('s-ow');
    expect(resolveScopeInList(scopes, 'scope-1785881026837')?._id).toBe('s-ow');
  });

  it('leaves a record claimed by two alias groups unresolved', () => {
    // No real entry is shared any more; add one for the duration of the test.
    CANONICAL_SCOPE_ALIASES['shared-probe'] = ['shared-probe', 'scope-shared'];
    CANONICAL_SCOPE_ALIASES['shared-probe-2'] = [
      'shared-probe-2',
      'scope-shared',
    ];
    try {
      const scopes = [world('s1', 'scope-shared', 'لعبة')];
      expect(resolveScopeInList(scopes, 'shared-probe')).toBeNull();
      expect(resolveScopeInList(scopes, 'shared-probe-2')).toBeNull();
      expect(resolveScopeInList(scopes, 'scope-shared')).toBeNull();
    } finally {
      delete CANONICAL_SCOPE_ALIASES['shared-probe'];
      delete CANONICAL_SCOPE_ALIASES['shared-probe-2'];
    }
  });

  it('returns null for nothing that matches', () => {
    expect(resolveScopeInList([world('s1', 'naruto')], 'bleach')).toBeNull();
    expect(resolveScopeInList([], '  ')).toBeNull();
  });
});
