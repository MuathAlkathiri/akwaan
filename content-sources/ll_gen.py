# -*- coding: utf-8 -*-
import csv, random, sys
import ll_data as l

CLUB, PLAYER = l.CLUB, l.PLAYER
rng = random.Random(20261129)
rows = []
LEAGUE = 'الدوري الإسباني'

def season_ar(s):
    # The end year is the start plus one. Gluing the start's century to the
    # stored digits gave «1999-1900» for 1999-00: the century had turned.
    head = int(s.split('-')[0])
    return f'{head}-{head + 1}'

def add(family, q, answer, options, src, key, mech='RYO', note=''):
    pool = [o for o in dict.fromkeys(options) if o != answer]
    rng.shuffle(pool)
    if mech == 'RYO' and len(pool) < 3:
        return
    rows.append({'family': family, 'variant': '', 'mechanic': mech,
                 'edition': LEAGUE, 'question_ar': q, 'answer_ar': str(answer),
                 'opt2': pool[0] if mech == 'RYO' else '',
                 'opt3': pool[1] if mech == 'RYO' else '',
                 'opt4': pool[2] if mech == 'RYO' else '',
                 'source': src, 'note': note, 'match_key': key})

all_clubs = list(dict.fromkeys([CLUB[c] for _, c in l.CHAMPIONS] +
                               [CLUB[s[2]] for s in l.PICHICHI]))
scorers = list(dict.fromkeys(PLAYER[s[1]] for s in l.PICHICHI))

for season, champ in l.CHAMPIONS:
    y, k = season_ar(season), f'll:{season}'
    add('بطل الموسم', f'مين بطل {LEAGUE} موسم {y}؟', CLUB[champ],
        all_clubs, l.SRC_TITLES, k)

for season, scorer, club, goals in l.PICHICHI:
    y, k = season_ar(season), f'll:{season}'
    add('هداف الموسم', f'مين أخذ البيتشيتشي في {LEAGUE} موسم {y}؟',
        PLAYER[scorer], scorers, l.SRC_SCORERS, k)
    add('نادي الهداف', f'مع أي نادٍ كان {PLAYER[scorer]} هدافًا موسم {y}؟',
        CLUB[club], all_clubs, l.SRC_SCORERS, k)
    add('أهداف الهداف', f'كم هدف سجّل {PLAYER[scorer]} في موسم {y}؟',
        goals, [], l.SRC_SCORERS, k, mech='مين أقرب', note='slider 15-55')

with open(sys.argv[1], 'w', newline='', encoding='utf-8-sig') as fh:
    w = csv.DictWriter(fh, fieldnames=list(rows[0].keys()))
    w.writeheader(); w.writerows(rows)

from collections import Counter
print(len(rows), 'rows')
for f, n in Counter(r['family'] for r in rows).most_common():
    print(f'  {f}: {n}')
