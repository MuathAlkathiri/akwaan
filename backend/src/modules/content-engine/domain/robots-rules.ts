/**
 * A site's own rules for automated readers (RFC 9309): the group that names
 * us, or the one for everybody; the longest rule that fits a path decides.
 */
interface Rule {
  allow: boolean;
  pattern: string;
}

/** «*» is anything and a last «$» is the end. Split, so no pattern can hang. */
function fits(pattern: string, path: string): boolean {
  const ends = pattern.endsWith('$');
  const parts = (ends ? pattern.slice(0, -1) : pattern).split('*');
  if (!path.startsWith(parts[0])) return false;
  let at = parts[0].length;
  for (const part of parts.slice(1)) {
    const found = path.indexOf(part, at);
    if (found < 0) return false;
    at = found + part.length;
  }
  if (!ends || at === path.length) return true;
  // The end must be the last part, wherever it first stood.
  const last = parts[parts.length - 1];
  return (
    parts.length > 1 &&
    path.endsWith(last) &&
    path.length - last.length >= at - last.length
  );
}

export function mayRead(robots: string, agent: string, path: string): boolean {
  const groups = new Map<string, Rule[]>();
  let names: string[] = [];
  let naming = false;
  for (const line of robots.slice(0, 500_000).split(/\r?\n/)) {
    const [, field, value] = /^\s*([a-z-]+)\s*:\s*([^#]*)/i.exec(line) ?? [];
    if (!field) continue;
    const key = field.toLowerCase();
    if (key === 'user-agent') {
      if (!naming) names = [];
      naming = true;
      const name = value.trim().toLowerCase();
      names.push(name);
      if (!groups.has(name)) groups.set(name, []);
    } else if (key === 'allow' || key === 'disallow') {
      naming = false;
      // An empty «Disallow» closes nothing.
      const pattern = value.trim();
      if (pattern)
        for (const name of names)
          groups.get(name)!.push({ allow: key === 'allow', pattern });
    }
  }
  const rules = groups.get(agent.toLowerCase()) ?? groups.get('*') ?? [];
  const best = rules
    .filter(({ pattern }) => fits(pattern, path))
    .sort(
      (a, b) =>
        b.pattern.length - a.pattern.length ||
        Number(b.allow) - Number(a.allow),
    )[0];
  return best?.allow ?? true;
}
