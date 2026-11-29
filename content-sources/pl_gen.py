# -*- coding: utf-8 -*-
import csv, random, sys
import pl_data as p

CLUB, PLAYER = p.CLUB, p.PLAYER
rng = random.Random(20261129)
rows = []
LEAGUE = 'الدوري الإنجليزي'

def season_ar(s):            # '2015-16' -> '2015-2016'
    # The end year is the start plus one. Gluing the start's century to the
    # stored digits gave «1999-1900» for 1999-00: the century had turned.
    head = int(s.split('-')[0])
    return f'{head}-{head + 1}'

def add(family, q, answer, options, src, key, variant='', mech='RYO', note=''):
    pool = [o for o in dict.fromkeys(options) if o != answer]
    rng.shuffle(pool)
    if mech == 'RYO' and len(pool) < 3:
        return
    rows.append({'family': family, 'variant': variant, 'mechanic': mech,
                 'edition': LEAGUE, 'question_ar': q, 'answer_ar': str(answer),
                 'opt2': pool[0] if mech == 'RYO' else '',
                 'opt3': pool[1] if mech == 'RYO' else '',
                 'opt4': pool[2] if mech == 'RYO' else '',
                 'source': src, 'note': note, 'match_key': key})

champions = [CLUB[s[1]] for s in p.TITLES]
runners = [CLUB[s[2]] for s in p.TITLES]
contenders = list(dict.fromkeys(champions + runners))

for season, champ, runner in p.TITLES:
    y, k = season_ar(season), f'pl:{season}'
    add('بطل الموسم', f'مين بطل {LEAGUE} موسم {y}؟', CLUB[champ],
        contenders, p.SRC_TITLES, k)
    add('وصيف الموسم', f'مين كان وصيف {LEAGUE} موسم {y}؟', CLUB[runner],
        contenders, p.SRC_TITLES, k)

scorers = [PLAYER[s[1]] for s in p.SCORERS]
for season, scorer, club, goals in p.SCORERS:
    y, k = season_ar(season), f'pl:{season}'
    add('هداف الموسم', f'مين هداف {LEAGUE} موسم {y}؟', PLAYER[scorer],
        scorers, p.SRC_SCORERS, k)
    add('نادي الهداف', f'مع أي نادٍ كان {PLAYER[scorer]} هدافًا موسم {y}؟',
        CLUB[club], contenders, p.SRC_SCORERS, k)
    # The tally is a slider, not four options: مين أقرب rather than اقرأ خصمك.
    add('أهداف الهداف', f'كم هدف سجّل {PLAYER[scorer]} في موسم {y}؟',
        goals, [], p.SRC_SCORERS, k, mech='مين أقرب', note='slider 15-40')

with open(sys.argv[1], 'w', newline='', encoding='utf-8-sig') as fh:
    w = csv.DictWriter(fh, fieldnames=list(rows[0].keys()))
    w.writeheader(); w.writerows(rows)

from collections import Counter
print(len(rows), 'rows')
for f, n in Counter(r['family'] for r in rows).most_common():
    print(f'  {f}: {n}')
