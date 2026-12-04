import { WorldContentStatus } from '../../world-content/domain/world-content.constants';
import {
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

  it('leaves a record claimed by two alias groups unresolved', () => {
    const scopes = [world('s1', 'scope-1785881026837', 'لعبة')];
    expect(resolveScopeInList(scopes, 'gta')).toBeNull();
    expect(resolveScopeInList(scopes, 'overwatch')).toBeNull();
    expect(resolveScopeInList(scopes, 'scope-1785881026837')).toBeNull();
  });

  it('returns null for nothing that matches', () => {
    expect(resolveScopeInList([world('s1', 'naruto')], 'bleach')).toBeNull();
    expect(resolveScopeInList([], '  ')).toBeNull();
  });
});
