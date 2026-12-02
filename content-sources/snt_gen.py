# -*- coding: utf-8 -*-
import csv, random, sys
import snt_data as d

T = d.TEAM
rng = random.Random(20261129)
rows = []

def add(family, q, answer, options, src, key, mech='RYO', note=''):
    pool = [o for o in dict.fromkeys(options) if o != answer]
    rng.shuffle(pool)
    if mech == 'RYO' and len(pool) < 3:
        return
    rows.append({'family': family, 'variant': '', 'mechanic': mech,
                 'edition': 'المنتخب السعودي', 'question_ar': q,
                 'answer_ar': str(answer),
                 'opt2': pool[0] if mech == 'RYO' else '',
                 'opt3': pool[1] if mech == 'RYO' else '',
                 'opt4': pool[2] if mech == 'RYO' else '',
                 'source': src, 'note': note, 'match_key': key})

finalists = [T[o] for _, o, *_ in d.ASIAN_FINALS] + ['إيران', 'الكويت', 'أستراليا', 'قطر']
scores = ['1-0','2-0','2-1','0-1','1-1','3-1','0-0','0-2','1-2','1-3','0-5','3-0']

for year, opp, score, outcome, pens in d.ASIAN_FINALS:
    k = f'snt:asian:{year}'
    add('الخصم في النهائي', f'مين واجه الأخضر في نهائي كأس آسيا {year}؟',
        T[opp], finalists, d.SRC_ASIAN, k)
    tail = ' قبل الترجيح' if pens else ''
    add('نتيجة النهائي', f'كم كم انتهى نهائي كأس آسيا {year}{tail}؟',
        score, scores, d.SRC_ASIAN, k, note=f'ترجيح {pens}' if pens else '')

opponents = [T[o] for _, o, *_ in d.WC_MATCHES]
for year, opp, score, outcome, rnd in d.WC_MATCHES:
    k = f'snt:wc:{year}:{opp}'
    add('نتيجة مباراة', f'كم كم انتهت مباراة الأخضر و{T[opp]} في مونديال {year}؟',
        score, scores, d.SRC_TEAM, k)

with open(sys.argv[1], 'w', newline='', encoding='utf-8-sig') as fh:
    w = csv.DictWriter(fh, fieldnames=list(rows[0].keys()))
    w.writeheader(); w.writerows(rows)

from collections import Counter
print(len(rows), 'rows')
for f, n in Counter(r['family'] for r in rows).most_common():
    print(f'  {f}: {n}')
