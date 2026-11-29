# -*- coding: utf-8 -*-
import csv, random, sys
import lg_data as g

rng = random.Random(20261129)
rows = []

def add(family, q, answer, options, key):
    pool = [o for o in dict.fromkeys(options) if o != answer]
    rng.shuffle(pool)
    if len(pool) < 3:
        return
    rows.append({'family': family, 'variant': '', 'mechanic': 'RYO',
                 'edition': 'الكرة الذهبية', 'question_ar': q, 'answer_ar': answer,
                 'opt2': pool[0], 'opt3': pool[1], 'opt4': pool[2],
                 'source': g.SRC, 'note': '', 'match_key': key})

players = list(dict.fromkeys(g.PLAYER[p] for _, p, _ in g.WINNERS))
clubs = list(dict.fromkeys(g.CLUB[c] for _, _, c in g.WINNERS))

for year, player, club in g.WINNERS:
    k = f'bdo:{year}'
    add('صاحب الكرة الذهبية', f'مين أخذ الكرة الذهبية سنة {year}؟',
        g.PLAYER[player], players, k)
    add('نادي صاحب الكرة الذهبية',
        f'مع أي نادٍ كان {g.PLAYER[player]} لما أخذ الكرة الذهبية سنة {year}؟',
        g.CLUB[club], clubs, k)

with open(sys.argv[1], 'w', newline='', encoding='utf-8-sig') as fh:
    w = csv.DictWriter(fh, fieldnames=list(rows[0].keys()))
    w.writeheader(); w.writerows(rows)
from collections import Counter
print(len(rows), 'rows')
for f, n in Counter(r['family'] for r in rows).most_common():
    print(f'  {f}: {n}')
