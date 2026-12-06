# -*- coding: utf-8 -*-
# UEFA Super Cup matches, read on 2026-11-29 from
# https://en.wikipedia.org/wiki/List_of_UEFA_Super_Cup_matches
#
# The UEFA_Super_Cup page was not used: it states outright that its winner and
# runner-up pairings were matched from a per-club performance table and are
# inferred, and it carries scores for four years only. This page carries the
# matches themselves.
#
# 1990-1997 were played over two legs. Their aggregate is not computed here:
# the list gives two scores without saying which club was at home in which
# leg, and an aggregate worked out from a guess is worse than none. Those
# years carry a winner and an opponent, no scoreline.
SRC = 'https://en.wikipedia.org/wiki/List_of_UEFA_Super_Cup_matches'

# (year, winner, opponent, score or None, shootout or None)
FINALS = [
 (1990,'Milan','Sampdoria',None,None),
 (1991,'Manchester United','Red Star Belgrade','1-0',None),
 (1992,'Barcelona','Werder Bremen',None,None),
 (1993,'Parma','Milan',None,None),
 (1994,'Milan','Arsenal',None,None),
 (1995,'Ajax','Zaragoza',None,None),
 (1996,'Juventus','Paris Saint-Germain',None,None),
 (1997,'Barcelona','Borussia Dortmund',None,None),
 (1998,'Chelsea','Real Madrid','1-0',None),
 (1999,'Lazio','Manchester United','1-0',None),
 (2000,'Galatasaray','Real Madrid','2-1',None),
 (2001,'Liverpool','Bayern Munich','3-2',None),
 (2002,'Real Madrid','Feyenoord','3-1',None),
 (2003,'Milan','Porto','1-0',None),
 (2004,'Valencia','Porto','2-1',None),
 (2005,'Liverpool','CSKA Moscow','3-1',None),
 (2006,'Sevilla','Barcelona','3-0',None),
 (2007,'Milan','Sevilla','3-1',None),
 (2008,'Zenit Saint Petersburg','Manchester United','2-1',None),
 (2009,'Barcelona','Shakhtar Donetsk','1-0',None),
 (2010,'Atletico Madrid','Inter Milan','2-0',None),
 (2011,'Barcelona','Porto','2-0',None),
 (2012,'Atletico Madrid','Chelsea','4-1',None),
 (2013,'Bayern Munich','Chelsea','2-2','5-4'),
 (2014,'Real Madrid','Sevilla','2-0',None),
 (2015,'Barcelona','Sevilla','5-4',None),
 (2016,'Real Madrid','Sevilla','3-2',None),
 (2017,'Real Madrid','Manchester United','2-1',None),
 (2018,'Atletico Madrid','Real Madrid','4-2',None),
 (2019,'Liverpool','Chelsea','2-2','5-4'),
 (2020,'Bayern Munich','Sevilla','2-1',None),
 (2021,'Chelsea','Villarreal','1-1','6-5'),
 (2022,'Real Madrid','Eintracht Frankfurt','2-0',None),
 (2023,'Manchester City','Sevilla','1-1','5-4'),
 (2024,'Real Madrid','Atalanta','2-0',None),
 (2025,'Paris Saint-Germain','Tottenham Hotspur','2-2','4-3'),
 (2026,'Paris Saint-Germain','Aston Villa','2-1',None),
]

CLUB = {
 'Milan':'ميلان','Sampdoria':'سامبدوريا','Manchester United':'مانشستر يونايتد',
 'Red Star Belgrade':'النجم الأحمر','Barcelona':'برشلونة','Werder Bremen':'فيردر بريمن',
 'Parma':'بارما','Arsenal':'أرسنال','Ajax':'أياكس','Zaragoza':'سرقسطة',
 'Juventus':'يوفنتوس','Paris Saint-Germain':'باريس سان جيرمان',
 'Borussia Dortmund':'بوروسيا دورتموند','Chelsea':'تشيلسي','Real Madrid':'ريال مدريد',
 'Lazio':'لاتسيو','Galatasaray':'غلطة سراي','Liverpool':'ليفربول',
 'Bayern Munich':'بايرن ميونخ','Feyenoord':'فينورد','Porto':'بورتو','Valencia':'فالنسيا',
 'CSKA Moscow':'تسيسكا موسكو','Sevilla':'إشبيلية','Zenit Saint Petersburg':'زينيت',
 'Shakhtar Donetsk':'شاختار دونيتسك','Atletico Madrid':'أتلتيكو مدريد',
 'Inter Milan':'إنتر ميلان','Villarreal':'فياريال','Eintracht Frankfurt':'آينتراخت فرانكفورت',
 'Manchester City':'مانشستر سيتي','Atalanta':'أتلانتا','Tottenham Hotspur':'توتنهام',
 'Aston Villa':'أستون فيلا',
}
