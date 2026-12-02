# -*- coding: utf-8 -*-
import csv, random, sys
import sl_data as d

CLUB, PLAYER = d.CLUB, d.PLAYER
rng = random.Random(20261129)
rows = []
LEAGUE = 'الدوري السعودي'

def season_ar(s):
    # The end year is the start plus one. Gluing the start's century to the
    # stored digits gave «1999-1900» for 1999-00: the century had turned.
    head = int(s.split('-')[0])
    return f'{head}-{head + 1}'

def add(family, q, answer, options, key, mech='RYO', note=''):
    pool = [o for o in dict.fromkeys(options) if o != answer]
    rng.shuffle(pool)
    if mech == 'RYO' and len(pool) < 3:
        return
    rows.append({'family': family, 'variant': '', 'mechanic': mech,
                 'edition': LEAGUE, 'question_ar': q, 'answer_ar': str(answer),
                 'opt2': pool[0] if mech == 'RYO' else '',
                 'opt3': pool[1] if mech == 'RYO' else '',
                 'opt4': pool[2] if mech == 'RYO' else '',
                 'source': d.SRC, 'note': note, 'match_key': key})

clubs = list(dict.fromkeys([CLUB[s[1]] for s in d.SEASONS] +
                           [CLUB[s[2]] for s in d.SEASONS] +
                           [CLUB[s[4]] for s in d.SEASONS if s[4]]))
scorers = list(dict.fromkeys(PLAYER[s[3]] for s in d.SEASONS if s[3]))

for season, champ, runner, scorer, club, goals in d.SEASONS:
    y, k = season_ar(season), f'sl:{season}'
    add('بطل الموسم', f'مين بطل {LEAGUE} موسم {y}؟', CLUB[champ], clubs, k)
    add('وصيف الموسم', f'مين كان وصيف {LEAGUE} موسم {y}؟', CLUB[runner], clubs, k)
    if not scorer:
        continue
    add('هداف الموسم', f'مين هداف {LEAGUE} موسم {y}؟', PLAYER[scorer], scorers, k)
    add('نادي الهداف', f'مع أي نادٍ كان {PLAYER[scorer]} هدافًا موسم {y}؟',
        CLUB[club], clubs, k)
    add('أهداف الهداف', f'كم هدف سجّل {PLAYER[scorer]} في موسم {y}؟',
        goals, [], k, mech='مين أقرب', note='slider 10-40')

with open(sys.argv[1], 'w', newline='', encoding='utf-8-sig') as fh:
    w = csv.DictWriter(fh, fieldnames=list(rows[0].keys()))
    w.writeheader(); w.writerows(rows)

from collections import Counter
print(len(rows), 'rows')
for f, n in Counter(r['family'] for r in rows).most_common():
    print(f'  {f}: {n}')
