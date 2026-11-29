# -*- coding: utf-8 -*-
# Saudi Arabia national team, read on 2026-11-29.
# Only matches whose score the source states are here. The 1998, 2002 and
# 2006 World Cups are summarised in prose there (goals conceded, points
# earned) without full scorelines, so no match question is built from them.
SRC_TEAM = 'https://en.wikipedia.org/wiki/Saudi_Arabia_national_football_team'
SRC_ASIAN = 'https://en.wikipedia.org/wiki/AFC_Asian_Cup'

# (year, opponent, saudi_score, outcome, shootout or None)
ASIAN_FINALS = [
 (1984,'China','2-0','فاز',None),
 (1988,'South Korea','0-0','فاز','4-3'),
 (1992,'Japan','0-1','خسر',None),
 (1996,'United Arab Emirates','0-0','فاز','4-2'),
 (2000,'Japan','0-1','خسر',None),
 (2007,'Iraq','0-1','خسر',None),
]

# (world cup year, opponent, score as "saudi-them", outcome, round)
WC_MATCHES = [
 (1994,'Sweden','1-3','خسر','دور الـ16'),
 (2018,'Russia','0-5','خسر','دور المجموعات'),
 (2018,'Uruguay','0-1','خسر','دور المجموعات'),
 (2018,'Egypt','2-1','فاز','دور المجموعات'),
 (2022,'Argentina','2-1','فاز','دور المجموعات'),
 (2022,'Poland','0-2','خسر','دور المجموعات'),
 (2022,'Mexico','1-2','خسر','دور المجموعات'),
]

# (year, furthest round reached)
WC_STAGE = [
 (1994,'دور الـ16'),(1998,'دور المجموعات'),(2002,'دور المجموعات'),
 (2006,'دور المجموعات'),(2018,'دور المجموعات'),(2022,'دور المجموعات'),
]

TEAM = {
 'China':'الصين','South Korea':'كوريا الجنوبية','Japan':'اليابان',
 'United Arab Emirates':'الإمارات','Iraq':'العراق','Sweden':'السويد',
 'Russia':'روسيا','Uruguay':'الأوروغواي','Egypt':'مصر','Argentina':'الأرجنتين',
 'Poland':'بولندا','Mexico':'المكسيك','Iran':'إيران','Kuwait':'الكويت',
 'Australia':'أستراليا','Qatar':'قطر','Jordan':'الأردن','India':'الهند',
}
