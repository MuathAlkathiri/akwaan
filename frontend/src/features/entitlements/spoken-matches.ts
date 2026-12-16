/**
 * A count of Matches the way it is said out loud here: «مباراة وحدة»,
 * «مباراتين», «3 مباريات», «12 مباراة».
 */
export function spokenMatches(count: number): string {
  if (count === 1) return "مباراة وحدة";
  if (count === 2) return "مباراتين";
  return count >= 3 && count <= 10 ? `${count} مباريات` : `${count} مباراة`;
}
