# -*- coding: utf-8 -*-
# La Liga, read on 2026-11-29.
# Runners-up are absent: the La Liga page gives champions per season but only
# total runner-up counts per club, and no second source was consulted, so the
# «وصيف الموسم» family is not built here rather than guessed.
SRC_TITLES = 'https://en.wikipedia.org/wiki/La_Liga'
SRC_SCORERS = 'https://en.wikipedia.org/wiki/Pichichi_Trophy'

CHAMPIONS = [
 ('1990-91','Barcelona'),('1991-92','Barcelona'),('1992-93','Barcelona'),
 ('1993-94','Barcelona'),('1994-95','Real Madrid'),('1995-96','Atletico Madrid'),
 ('1996-97','Real Madrid'),('1997-98','Barcelona'),('1998-99','Barcelona'),
 ('1999-00','Deportivo La Coruna'),('2000-01','Real Madrid'),('2001-02','Valencia'),
 ('2002-03','Real Madrid'),('2003-04','Valencia'),('2004-05','Barcelona'),
 ('2005-06','Barcelona'),('2006-07','Real Madrid'),('2007-08','Real Madrid'),
 ('2008-09','Barcelona'),('2009-10','Barcelona'),('2010-11','Barcelona'),
 ('2011-12','Real Madrid'),('2012-13','Barcelona'),('2013-14','Atletico Madrid'),
 ('2014-15','Barcelona'),('2015-16','Barcelona'),('2016-17','Real Madrid'),
 ('2017-18','Barcelona'),('2018-19','Barcelona'),('2019-20','Real Madrid'),
 ('2020-21','Atletico Madrid'),('2021-22','Real Madrid'),('2022-23','Barcelona'),
 ('2023-24','Real Madrid'),('2024-25','Barcelona'),('2025-26','Barcelona'),
]

# (season, scorer, club, goals)
PICHICHI = [
 ('1990-91','Emilio Butragueno','Real Madrid',19),
 ('1991-92','Manolo','Atletico Madrid',27),
 ('1992-93','Bebeto','Deportivo La Coruna',29),
 ('1993-94','Romario','Barcelona',30),
 ('1994-95','Ivan Zamorano','Real Madrid',28),
 ('1995-96','Juan Antonio Pizzi','Tenerife',31),
 ('1996-97','Ronaldo','Barcelona',34),
 ('1997-98','Christian Vieri','Atletico Madrid',24),
 ('1998-99','Raul','Real Madrid',25),
 ('1999-00','Salva','Racing Santander',27),
 ('2000-01','Raul','Real Madrid',24),
 ('2001-02','Diego Tristan','Deportivo La Coruna',21),
 ('2002-03','Roy Makaay','Deportivo La Coruna',29),
 ('2003-04','Ronaldo','Real Madrid',25),
 ('2004-05','Diego Forlan','Villarreal',25),
 ('2005-06','Samuel Etoo','Barcelona',26),
 ('2006-07','Ruud van Nistelrooy','Real Madrid',25),
 ('2007-08','Dani Guiza','Mallorca',27),
 ('2008-09','Diego Forlan','Atletico Madrid',32),
 ('2009-10','Lionel Messi','Barcelona',34),
 ('2010-11','Cristiano Ronaldo','Real Madrid',40),
 ('2011-12','Lionel Messi','Barcelona',50),
 ('2012-13','Lionel Messi','Barcelona',46),
 ('2013-14','Cristiano Ronaldo','Real Madrid',31),
 ('2014-15','Cristiano Ronaldo','Real Madrid',48),
 ('2015-16','Luis Suarez','Barcelona',40),
 ('2016-17','Lionel Messi','Barcelona',37),
 ('2017-18','Lionel Messi','Barcelona',34),
 ('2018-19','Lionel Messi','Barcelona',36),
 ('2019-20','Lionel Messi','Barcelona',25),
 ('2020-21','Lionel Messi','Barcelona',30),
 ('2021-22','Karim Benzema','Real Madrid',27),
 ('2022-23','Robert Lewandowski','Barcelona',23),
 ('2023-24','Artem Dovbyk','Girona',24),
 ('2024-25','Kylian Mbappe','Real Madrid',31),
 ('2025-26','Kylian Mbappe','Real Madrid',25),
]

CLUB = {
 'Barcelona':'برشلونة','Real Madrid':'ريال مدريد','Atletico Madrid':'أتلتيكو مدريد',
 'Deportivo La Coruna':'ديبورتيفو لاكورونيا','Valencia':'فالنسيا','Tenerife':'تينيريفي',
 'Racing Santander':'راسينغ سانتاندير','Villarreal':'فياريال','Mallorca':'مايوركا',
 'Girona':'جيرونا',
}

PLAYER = {
 'Emilio Butragueno':'بوتراغينيو','Manolo':'مانولو','Bebeto':'بيبيتو','Romario':'روماريو',
 'Ivan Zamorano':'إيفان زامورانو','Juan Antonio Pizzi':'بيتزي','Ronaldo':'رونالدو',
 'Christian Vieri':'كريستيان فييري','Raul':'راؤول','Salva':'سالفا',
 'Diego Tristan':'دييغو تريستان','Roy Makaay':'روي ماكاي','Diego Forlan':'دييغو فورلان',
 'Samuel Etoo':"صامويل إيتو",'Ruud van Nistelrooy':'فان نيستلروي','Dani Guiza':'داني غويزا',
 'Lionel Messi':'ليونيل ميسي','Cristiano Ronaldo':'كريستيانو رونالدو',
 'Luis Suarez':'لويس سواريز','Karim Benzema':'كريم بنزيما',
 'Robert Lewandowski':'ليفاندوفسكي','Artem Dovbyk':'دوفبيك','Kylian Mbappe':'كيليان مبابي',
}
