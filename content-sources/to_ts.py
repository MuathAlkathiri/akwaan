# -*- coding: utf-8 -*-
"""Renders a league's python data as the TypeScript the engine reads.

Transcribing 36 seasons by hand three times invites exactly the kind of
silent error this whole effort is meant to avoid, so the TypeScript is
generated from the same rows the CSVs were.
"""
import sys

def q(v):
    return "'" + str(v).replace("\\", "\\\\").replace("'", "\\'") + "'"

def seasons_from_pairs(champions, scorers_by_season, runners=None):
    out = []
    for season, champ in champions:
        runner = (runners or {}).get(season)
        sc = scorers_by_season.get(season)
        parts = [q(season), q(champ)]
        if runner or sc:
            parts.append(q(runner) if runner else 'undefined')
        if sc:
            parts.append('[%s, %s, %d]' % (q(sc[0]), q(sc[1]), sc[2]))
        out.append('    s(%s),' % ', '.join(parts))
    return '\n'.join(out)

def render(const, scope, name, source, note, body):
    return f"""
/**
{note}
 */
export const {const}: LeagueRecord = {{
  scopeKey: '{scope}',
  name: '{name}',
  source: '{source}',
  seasons: [
{body}
  ],
}};
"""
