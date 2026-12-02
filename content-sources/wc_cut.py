# -*- coding: utf-8 -*-
"""The editorial pass: true is not the same as interesting.

Every rule below is a judgement, not a fact, and is written out so it can be
argued with. The cut rows are kept in their own file rather than deleted.
"""
import csv, io, sys, re

# Sides a Saudi living room reacts to. Tier 1 carries a question on its own;
# tier 2 carries one when something happened; everyone else needs the match
# itself to be the reason.
T1 = {'البرازيل','الأرجنتين','ألمانيا','فرنسا','إسبانيا','إيطاليا','إنجلترا','البرتغال','هولندا'}
T2 = {'كرواتيا','بلجيكا','الأوروغواي','المغرب','المكسيك','اليابان','السعودية','السنغال',
      'نيجيريا','غانا','الكاميرون','مصر','تونس','الجزائر','كوريا الجنوبية','أمريكا',
      'كولومبيا','تشيلي','السويد','الدنمارك','سويسرا','بولندا','روسيا','قطر'}

def tier(name): return 1 if name in T1 else 2 if name in T2 else 3
def teams_in(text): return [t for t in (T1 | T2) if t in text]

BIG_ROUNDS = ('النهائي', 'نصف النهائي')

def keep(row):
    fam, q, ans, note = row['family'], row['question_ar'], row['answer_ar'], row['note']
    big = any(r in q for r in BIG_ROUNDS)

    if fam in ('بطل المونديال', 'نتيجة الترجيح'):
        return True, ''                      # a shootout is never dull

    if fam == 'الخصم في الدور':
        subject = re.search(r'مين واجه (.+?) في', q)
        subject = subject.group(1) if subject else ''
        if big: return True, ''
        if tier(subject) == 3:
            return False, 'السؤال عن منتخب ما أحد يتذكره في ذاك الدور'
        if 'ربع النهائي' in q: return True, ''
        return (tier(subject) == 1), 'دور الـ16 بين منتخبين ما فيهم اسم كبير'

    if fam == 'من أقصى من':
        out = re.search(r'مين أقصى (.+?) من', q)
        out = out.group(1) if out else ''
        if big: return True, ''
        if tier(out) == 3:
            return False, 'خروج منتخب ما أحد ينتظره ما هو مفاجأة'
        return True, ''

    if fam == 'نتيجة مباراة':
        if big or note.startswith('ترجيح'): return True, ''
        try:
            a, b = (int(x) for x in ans.split('-'))
        except ValueError:
            return True, ''
        if abs(a - b) >= 3 or a + b >= 5: return True, ''   # a scoreline people repeat
        named = teams_in(q)
        if len(named) == 2 and all(tier(t) == 1 for t in named): return True, ''
        return False, 'نتيجة عادية في مباراة عادية'

    if fam == 'المتأهل من المجموعة':
        # The group is named by its winner, so the question text carries one
        # team and the answer carries two: both have to be read, or a group
        # led by the Netherlands looks nameless.
        return (len(teams_in(q + ' ' + ans)) >= 2), 'مجموعة بلا اسم كبير'

    if fam == 'الناقص من الجدول':
        shown = re.search(r'المعروض: (.+?)\. مين', q)
        shown = [s.strip() for s in shown.group(1).split('،')] if shown else []
        # Hiding a side nobody placed is a question with nothing to reason from.
        if tier(ans) == 3:
            return False, 'المخفي منتخب ما أحد يتذكر موقعه'
        # A table missing Germany is a question whatever else is on it.
        if tier(ans) == 1:
            return True, ''
        if sum(1 for s in shown if tier(s) <= 2) < 2:
            return False, 'المعروض كله منتخبات باهتة'
        return True, ''

    return True, ''

rows = list(csv.DictReader(io.open(sys.argv[1], encoding='utf-8-sig')))
kept, cut = [], []

# Asking "who did A face" and "who did B face" about the same match is one
# question asked twice. Keep the side the room cares about, drop the mirror.
best_side = {}
for row in rows:
    if row['family'] != 'الخصم في الدور':
        continue
    subject = re.search(r'مين واجه (.+?) في', row['question_ar'])
    if not subject:
        continue
    subject = subject.group(1)
    match = frozenset((subject, row['answer_ar'])), row['edition'], row['question_ar'].split('في ')[-1]
    current = best_side.get(match)
    if current is None or tier(subject) < tier(current):
        best_side[match] = subject

# One withheld row per group: four versions of the same table is four of the
# same question.
group_taken = set()

for row in rows:
    ok, why = keep(row)
    if ok and row['family'] == 'الخصم في الدور':
        subject = re.search(r'مين واجه (.+?) في', row['question_ar'])
        subject = subject.group(1) if subject else ''
        match = frozenset((subject, row['answer_ar'])), row['edition'], row['question_ar'].split('في ')[-1]
        if best_side.get(match) != subject:
            ok, why = False, 'نفس المباراة مسؤول عنها من الطرف الآخر'
    if ok and row['family'] == 'الناقص من الجدول':
        key = (row['edition'], re.search(r'مجموعة (\w)', row['question_ar']).group(1))
        if key in group_taken:
            ok, why = False, 'نفس الجدول مسؤول عنه مرة'
        else:
            group_taken.add(key)
    (kept if ok else cut).append({**row, 'cut_reason': '' if ok else why})

for name, data in (('kept', kept), ('cut', cut)):
    with io.open(sys.argv[2] if name == 'kept' else sys.argv[3], 'w', newline='', encoding='utf-8-sig') as fh:
        w = csv.DictWriter(fh, fieldnames=list(data[0].keys()))
        w.writeheader(); w.writerows(data)

from collections import Counter
print(f'kept {len(kept)} of {len(rows)}, cut {len(cut)}')
print('-- kept by family:')
for f, c in Counter(r['family'] for r in kept).most_common(): print(f'   {f}: {c}')
print('-- cut by reason:')
for r, c in Counter(x['cut_reason'] for x in cut).most_common(): print(f'   {r}: {c}')
