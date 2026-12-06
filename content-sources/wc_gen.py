# -*- coding: utf-8 -*-
"""Turns the verified tournament data into review rows.

Every question's answer comes from the data, and every wrong option is a real
team from the same tournament — nothing is invented, and no option is a team
that was not there.
"""
import csv, random, sys
import wc_data as d

AR, ED, KO, GROUPS, RA = d.AR, d.EDITIONS, d.KO, d.GROUPS, d.ROUND_AR
rng = random.Random(20261129)
rows = []

def add(family, mech, year, q, answer, options, source, note='', key=''):
    pool = [o for o in options if o != answer]
    rng.shuffle(pool)
    rows.append({
        'family': family, 'mechanic': mech, 'edition': f'{ED[year]} {year}',
        'question_ar': q, 'answer_ar': answer,
        'opt2': pool[0] if len(pool) > 0 else '',
        'opt3': pool[1] if len(pool) > 1 else '',
        'opt4': pool[2] if len(pool) > 2 else '',
        'source': source, 'note': note,
        # Two questions about the same match or the same table should not land
        # in one batch, however different they read.
        'match_key': key,
    })

# A host alone does not name a tournament: Germany held 1974 and 2006, Brazil
# 1950 and 2014. Read aloud, «مونديال ألمانيا» is two different tournaments,
# so every question carries the year beside the host.
for year, matches in KO.items():
    ed, src = f'{ED[year]} {year}', d.SRC[year]
    teams_in = sorted({t for m in matches for t in (m[1], m[2])})

    # Late rounds hold too few sides to furnish three wrong options: a
    # semi-final has four teams in all, so after the two in the question only
    # two remain. Widen to the sides that reached the quarter-finals — every
    # one of them a team that was genuinely still in the tournament.
    wider = [AR[t] for m in matches if m[0] in (d.QF, d.SF, d.FIN, d.F3) for t in (m[1], m[2])]

    for rnd, home, away, score, winner, shootout in matches:
        loser = away if winner == home else home
        same_round = [AR[t] for m in matches if m[0] == rnd for t in (m[1], m[2])]
        if len(set(same_round)) < 6:
            same_round = list(dict.fromkeys(same_round + wider))

        # 1. Who did X face in this round
        for subject, other in ((home, away), (away, home)):
            add('الخصم في الدور', 'RYO', year,
                f'مين واجه {AR[subject]} في {RA[rnd]} بمونديال {ed}؟',
                AR[other], [x for x in same_round if x != AR[subject]], src,
                key=f'{year}:{rnd}:' + '|'.join(sorted((home, away))))

        # 2. Who knocked X out. Not the third-place match, which eliminates
        #    nobody, and not the final, where the loser is a runner-up rather
        #    than a side that was knocked out.
        if rnd not in (d.F3, d.FIN):
            add('من أقصى من', 'RYO', year,
                f'مين أقصى {AR[loser]} من {RA[rnd]} بمونديال {ed}؟',
                AR[winner], [x for x in same_round if x != AR[loser]], src,
                key=f'{year}:{rnd}:' + '|'.join(sorted((home, away))))

        # 3. The scoreline
        # "انتهى" for a masculine subject (نهائي، ترجيح) and "انتهت" for a
        # feminine one (مباراة): the verb is picked with the label.
        label, verb = {
            d.FIN: (f'نهائي مونديال {ed}', 'انتهى'),
            d.F3: (f'مباراة المركز الثالث بمونديال {ed}', 'انتهت'),
        }.get(rnd, (f'مباراة {AR[home]} و{AR[away]} في {RA[rnd]} بمونديال {ed}', 'انتهت'))
        tail = ' قبل الترجيح' if shootout else ''
        add('نتيجة مباراة', 'RYO', year,
            f'كم كم {verb} {label}{tail}؟', score,
            ['1-0', '2-1', '3-1', '2-0', '1-1', '3-0', '2-2', '4-1', '0-0', '3-2'], src,
            f'ترجيح {shootout}' if shootout else '',
            key=f'{year}:{rnd}:' + '|'.join(sorted((home, away))))

        if rnd == d.FIN:
            add('بطل المونديال', 'RYO', year,
                f'مين فاز بنهائي مونديال {ed}؟', AR[winner],
                [AR[t] for t in teams_in], src,
                key=f'{year}:{rnd}:' + '|'.join(sorted((home, away))))

        if shootout:
            add('نتيجة الترجيح', 'RYO', year,
                f'كم كم انتهى ترجيح {label}؟', shootout,
                ['3-1', '4-2', '5-3', '4-3', '3-0', '5-4', '4-1'], src,
                key=f'{year}:{rnd}:' + '|'.join(sorted((home, away))))

for year, groups in GROUPS.items():
    ed, src = f'{ED[year]} {year}', d.SRC_GROUP[year]
    for letter, teams in groups.items():
        ar = [AR[t] for t in teams]
        # 4. Who went through
        add('المتأهل من المجموعة', 'RYO', year,
            f'مين تأهل من مجموعة {ar[0]} في مونديال {ed}؟',
            f'{ar[0]} و{ar[1]}',
            [f'{ar[0]} و{ar[2]}', f'{ar[1]} و{ar[2]}', f'{ar[0]} و{ar[3]}', f'{ar[2]} و{ar[3]}'], src,
            key=f'{year}:group:{letter}')
        # 5. The withheld-row table is NOT imported: the engine composes it
        #    from `football-groups.ts`, where the drawing and the answer come
        #    from the same four rows. Importing text rows for it would leave
        #    two sources of the same question disagreeing.
        for hidden in []:
            shown = [t for i, t in enumerate(ar) if i != hidden]
            add('الناقص من الجدول', 'القنبلة', year,
                f'مجموعة {letter} مونديال {ed} — المعروض: {"، ".join(shown)}. مين الناقص؟',
                ar[hidden],
                [AR[t] for t in {x for g in groups.values() for x in g} if AR[t] not in ar], src,
                'يُرسم جدولًا بصف مخفي', key=f'{year}:group:{letter}')

with open(sys.argv[1], 'w', newline='', encoding='utf-8-sig') as fh:
    writer = csv.DictWriter(fh, fieldnames=list(rows[0].keys()))
    writer.writeheader()
    writer.writerows(rows)

from collections import Counter
print(len(rows), 'rows')
for family, count in Counter(r['family'] for r in rows).most_common():
    print(f'  {family}: {count}')
