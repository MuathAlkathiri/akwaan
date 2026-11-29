# -*- coding: utf-8 -*-
import csv, random, sys
import sc_data as c

CLUB = c.CLUB
rng = random.Random(20261129)
rows = []
CUP = 'السوبر الأوروبي'

def add(family, q, answer, options, key, note=''):
    pool = [o for o in dict.fromkeys(options) if o != answer]
    rng.shuffle(pool)
    if len(pool) < 3:
        return
    rows.append({'family': family, 'variant': '', 'mechanic': 'RYO',
                 'edition': CUP, 'question_ar': q, 'answer_ar': answer,
                 'opt2': pool[0], 'opt3': pool[1], 'opt4': pool[2],
                 'source': c.SRC, 'note': note, 'match_key': key})

clubs = list(dict.fromkeys([CLUB[f[1]] for f in c.FINALS] + [CLUB[f[2]] for f in c.FINALS]))
scores = ['1-0','2-1','3-1','2-0','1-1','3-0','2-2','4-1','4-2','3-2','5-4']
pens = ['5-4','4-3','6-5','3-1','4-2','5-3']

for year, win, lose, score, shootout in c.FINALS:
    k = f'usc:{year}'
    add('الخصم في النهائي', f'مين واجه {CLUB[win]} في {CUP} {year}؟', CLUB[lose], clubs, k)
    add('بطل السوبر', f'مين فاز بالسوبر الأوروبي {year}؟', CLUB[win], clubs, k)
    if score:
        tail = ' قبل الترجيح' if shootout else ''
        add('نتيجة النهائي', f'كم كم انتهى {CUP} {year}{tail}؟', score, scores, k,
            note=f'ترجيح {shootout}' if shootout else '')
    if shootout:
        add('نتيجة الترجيح', f'كم كم انتهى ترجيح {CUP} {year}؟', shootout, pens, k)

with open(sys.argv[1], 'w', newline='', encoding='utf-8-sig') as fh:
    w = csv.DictWriter(fh, fieldnames=list(rows[0].keys()))
    w.writeheader(); w.writerows(rows)
from collections import Counter
print(len(rows), 'rows')
for f, n in Counter(r['family'] for r in rows).most_common():
    print(f'  {f}: {n}')
