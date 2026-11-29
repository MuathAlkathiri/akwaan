# -*- coding: utf-8 -*-
# Champions League / European Cup finals, read on 2026-11-29 from
# https://en.wikipedia.org/wiki/List_of_European_Cup_and_UEFA_Champions_League_finals
# Nothing here is written from memory.
# (season, winner, score, runner_up, shootout or None, venue, city)
SRC = 'https://en.wikipedia.org/wiki/List_of_European_Cup_and_UEFA_Champions_League_finals'

FINALS = [
 ('1989-90','Milan','1-0','Benfica',None,'Praterstadion','Vienna'),
 ('1990-91','Red Star Belgrade','0-0','Marseille','5-3','Stadio San Nicola','Bari'),
 ('1991-92','Barcelona','1-0','Sampdoria',None,'Wembley Stadium','London'),
 ('1992-93','Marseille','1-0','Milan',None,'Olympiastadion','Munich'),
 ('1993-94','Milan','4-0','Barcelona',None,'Olympic Stadium','Athens'),
 ('1994-95','Ajax','1-0','Milan',None,'Ernst-Happel-Stadion','Vienna'),
 ('1995-96','Juventus','1-1','Ajax','4-2','Stadio Olimpico','Rome'),
 ('1996-97','Borussia Dortmund','3-1','Juventus',None,'Olympiastadion','Munich'),
 ('1997-98','Real Madrid','1-0','Juventus',None,'Amsterdam Arena','Amsterdam'),
 ('1998-99','Manchester United','2-1','Bayern Munich',None,'Camp Nou','Barcelona'),
 ('1999-00','Real Madrid','3-0','Valencia',None,'Stade de France','Saint-Denis'),
 ('2000-01','Bayern Munich','1-1','Valencia','5-4','San Siro','Milan'),
 ('2001-02','Real Madrid','2-1','Bayer Leverkusen',None,'Hampden Park','Glasgow'),
 ('2002-03','Milan','0-0','Juventus','3-2','Old Trafford','Manchester'),
 ('2003-04','Porto','3-0','Monaco',None,'Arena AufSchalke','Gelsenkirchen'),
 ('2004-05','Liverpool','3-3','Milan','3-2','Ataturk Olympic Stadium','Istanbul'),
 ('2005-06','Barcelona','2-1','Arsenal',None,'Stade de France','Saint-Denis'),
 ('2006-07','Milan','2-1','Liverpool',None,'Olympic Stadium','Athens'),
 ('2007-08','Manchester United','1-1','Chelsea','6-5','Luzhniki Stadium','Moscow'),
 ('2008-09','Barcelona','2-0','Manchester United',None,'Stadio Olimpico','Rome'),
 ('2009-10','Inter Milan','2-0','Bayern Munich',None,'Santiago Bernabeu','Madrid'),
 ('2010-11','Barcelona','3-1','Manchester United',None,'Wembley Stadium','London'),
 ('2011-12','Chelsea','1-1','Bayern Munich','4-3','Allianz Arena','Munich'),
 ('2012-13','Bayern Munich','2-1','Borussia Dortmund',None,'Wembley Stadium','London'),
 ('2013-14','Real Madrid','4-1','Atletico Madrid',None,'Estadio da Luz','Lisbon'),
 ('2014-15','Barcelona','3-1','Juventus',None,'Olympiastadion','Berlin'),
 ('2015-16','Real Madrid','1-1','Atletico Madrid','5-3','San Siro','Milan'),
 ('2016-17','Real Madrid','4-1','Juventus',None,'Millennium Stadium','Cardiff'),
 ('2017-18','Real Madrid','3-1','Liverpool',None,'NSC Olimpiyskiy Stadium','Kyiv'),
 ('2018-19','Liverpool','2-0','Tottenham Hotspur',None,'Metropolitano Stadium','Madrid'),
 ('2019-20','Bayern Munich','1-0','Paris Saint-Germain',None,'Estadio da Luz','Lisbon'),
 ('2020-21','Chelsea','1-0','Manchester City',None,'Estadio do Dragao','Porto'),
 ('2021-22','Real Madrid','1-0','Liverpool',None,'Stade de France','Saint-Denis'),
 ('2022-23','Manchester City','1-0','Inter Milan',None,'Ataturk Olympic Stadium','Istanbul'),
 ('2023-24','Real Madrid','2-0','Borussia Dortmund',None,'Wembley Stadium','London'),
 ('2024-25','Paris Saint-Germain','5-0','Inter Milan',None,'Allianz Arena','Munich'),
 ('2025-26','Paris Saint-Germain','1-1','Arsenal','4-3','Puskas Arena','Budapest'),
]

CLUB = {
 'Milan':'ميلان','Benfica':'بنفيكا','Red Star Belgrade':'النجم الأحمر','Marseille':'مارسيليا',
 'Barcelona':'برشلونة','Sampdoria':'سامبدوريا','Ajax':'أياكس','Juventus':'يوفنتوس',
 'Borussia Dortmund':'بوروسيا دورتموند','Real Madrid':'ريال مدريد','Manchester United':'مانشستر يونايتد',
 'Bayern Munich':'بايرن ميونخ','Valencia':'فالنسيا','Bayer Leverkusen':'باير ليفركوزن',
 'Porto':'بورتو','Monaco':'موناكو','Liverpool':'ليفربول','Arsenal':'أرسنال','Chelsea':'تشيلسي',
 'Inter Milan':'إنتر ميلان','Atletico Madrid':'أتلتيكو مدريد','Tottenham Hotspur':'توتنهام',
 'Paris Saint-Germain':'باريس سان جيرمان','Manchester City':'مانشستر سيتي',
}

VENUE = {
 'Praterstadion':'براتر','Stadio San Nicola':'سان نيكولا','Wembley Stadium':'ويمبلي',
 'Olympiastadion':'الأولمبي','Olympic Stadium':'الأولمبي','Ernst-Happel-Stadion':'إرنست هابل',
 'Stadio Olimpico':'الأولمبيكو','Amsterdam Arena':'أمستردام أرينا','Camp Nou':'كامب نو',
 'Stade de France':'ستاد دو فرانس','San Siro':'سان سيرو','Hampden Park':'هامبدن بارك',
 'Old Trafford':'أولد ترافورد','Arena AufSchalke':'أرينا أوف شالكه',
 'Ataturk Olympic Stadium':'أتاتورك الأولمبي','Luzhniki Stadium':'لوجنيكي',
 'Santiago Bernabeu':'سانتياغو برنابيو','Allianz Arena':'أليانز أرينا',
 'Estadio da Luz':'استاد النور','Millennium Stadium':'الألفية',
 'NSC Olimpiyskiy Stadium':'أولمبيسكي','Metropolitano Stadium':'ميتروبوليتانو',
 'Estadio do Dragao':'التنين','Puskas Arena':'بوشكاش أرينا',
}

CITY = {
 'Vienna':'فيينا','Bari':'باري','London':'لندن','Munich':'ميونخ','Athens':'أثينا',
 'Rome':'روما','Amsterdam':'أمستردام','Barcelona':'برشلونة','Saint-Denis':'سان دوني',
 'Milan':'ميلانو','Glasgow':'غلاسكو','Manchester':'مانشستر','Gelsenkirchen':'غيلسنكيرشن',
 'Istanbul':'إسطنبول','Moscow':'موسكو','Madrid':'مدريد','Lisbon':'لشبونة','Berlin':'برلين',
 'Cardiff':'كارديف','Kyiv':'كييف','Porto':'بورتو','Budapest':'بودابست',
}
