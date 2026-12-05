/**
 * A Scope's colour: its place among its World's Scopes, in `sortOrder`.
 *
 * Derived, never stored, so a new Scope is coloured the moment it exists and
 * there is no colour field in the database. By place rather than by a hash of
 * the id (the way `discTint` picks a World's colour) because a hash repeats
 * colours long before the twelfth Scope: two of five Scopes came out the same
 * pink on the first try. By place, the first twelve Scopes of a World are
 * always twelve different colours; from the thirteenth they repeat, and the
 * name is what tells two Scopes apart.
 *
 * The cost: a Scope added before another, or a change of order, shifts the
 * colours after it. Colour here identifies a Scope on one screen, not across
 * visits, so that is the better trade.
 */
export const SCOPE_TINTS = [
  "#B49EE0", // بنفسجي
  "#EFC96B", // ذهبي
  "#8CC9B8", // أخضر مائي
  "#E58FA5", // وردي
  "#8DB8F0", // سماوي
  "#F2A66B", // برتقالي
  "#B5D66B", // ليموني
  "#C9B79A", // رملي
  "#EE8377", // مرجاني
  "#D58AD8", // أرجواني
  "#A7B3C6", // رمادي أزرق
  "#F4EDD8", // كريمي
] as const;

export function scopeTint(position: number): string {
  return SCOPE_TINTS[
    ((position % SCOPE_TINTS.length) + SCOPE_TINTS.length) % SCOPE_TINTS.length
  ];
}
