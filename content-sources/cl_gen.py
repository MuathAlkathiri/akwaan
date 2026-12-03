# -*- coding: utf-8 -*-
"""Champions League situation questions from the finals list.

Every answer comes from the data; every wrong option is a club that really
played a final, or a venue that really hosted one.
"""
import csv, random, sys
import cl_data as c

CLUB, VENUE, CITY, SRC = c.CLUB, c.VENUE, c.CITY, c.SRC
rng = random.Random(20261129)
rows = []

def year(season):            # '2004-05' -> '2005'
    head, tail = season.split('-')
    return head[:2] + tail if len(tail) == 2 else tail

def add(family, q, answer, options, key, note='', variant=''):
    pool = [o for o in dict.fromkeys(options) if o != answer]
    rng.shuffle(pool)
    if len(pool) < 3:
        return
    rows.append({'family': family, 'variant': variant, 'mechanic': 'RYO',
                 'edition': 'أبطال أوروبا',
                 'question_ar': q, 'answer_ar': answer,
                 'opt2': pool[0], 'opt3': pool[1], 'opt4': pool[2],
                 'source': SRC, 'note': note, 'match_key': key})

all_clubs = [CLUB[t] for f in c.FINALS for t in (f[1], f[3])]
all_venues = [VENUE[f[5]] for f in c.FINALS]
all_cities = [CITY[f[6]] for f in c.FINALS]

def competition(season):
    """The name the tournament carried that season.

    The Champions League name began in 1992-93; before it the same trophy was
    the European Cup. Calling a 1991 final a Champions League final would be
    wrong, and the kind of wrong a fan hears immediately.
    """
    return 'كأس أوروبا' if int(season[:4]) < 1992 else 'أبطال أوروبا'

for season, win, score, lose, pens, venue, city in c.FINALS:
    y = year(season)
    comp = competition(season)
    k = f'cl:{season}'
    w, l, v, ct = CLUB[win], CLUB[lose], VENUE[venue], CITY[city]

    add('الخصم في النهائي', f'مين واجه {w} في نهائي {comp} {y}؟', l, all_clubs, k)
    add('بطل النسخة', f'مين فاز بنهائي {comp} {y}؟', w, all_clubs, k, variant='recent')
    add('ملعب النهائي', f'في أي ملعب صار نهائي {comp} {y}؟', v, all_venues, k, variant='stadium')
    add('ملعب النهائي', f'في أي مدينة صار نهائي {comp} {y}؟', ct, all_cities, k, variant='city')

    tail = ' قبل الترجيح' if pens else ''
    add('نتيجة النهائي', f'كم كم انتهى نهائي {comp} {y}{tail}؟', score,
        ['1-0', '2-1', '3-1', '2-0', '1-1', '3-0', '0-0', '4-1', '3-3', '2-2', '5-0', '4-0'],
        k, f'ترجيح {pens}' if pens else '')

    if pens:
        add('نتيجة الترجيح', f'كم كم انتهى ترجيح نهائي {comp} {y}؟', pens,
            ['3-1', '4-2', '5-3', '4-3', '3-2', '5-4', '6-5', '4-1'], k)

with open(sys.argv[1], 'w', newline='', encoding='utf-8-sig') as fh:
    w = csv.DictWriter(fh, fieldnames=list(rows[0].keys()))
    w.writeheader(); w.writerows(rows)

from collections import Counter
print(len(rows), 'rows')
for f, n in Counter(r['family'] for r in rows).most_common():
    print(f'  {f}: {n}')
