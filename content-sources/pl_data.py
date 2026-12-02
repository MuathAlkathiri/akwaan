# -*- coding: utf-8 -*-
# Premier League, read on 2026-11-29. Champions and runners-up were read from
# two independent pages that agree line for line; the Golden Boot came from
# the seasons table and the Golden Boot page, which also agree.
#
# Relegation is NOT here. The seasons table warned its own relegation column
# was misaligned, and a spot check proved it: it lists QPR, Norwich and
# Swansea as relegated in 2010-11, when those three were promoted into
# 2011-12. The column had mixed promotion with relegation, so none of it is
# used.
SRC_TITLES = 'https://en.wikipedia.org/wiki/List_of_English_football_champions'
SRC_SCORERS = 'https://en.wikipedia.org/wiki/Premier_League_Golden_Boot'

# (season, champion, runner_up)
TITLES = [
 ('1992-93','Manchester United','Aston Villa'),
 ('1993-94','Manchester United','Blackburn Rovers'),
 ('1994-95','Blackburn Rovers','Manchester United'),
 ('1995-96','Manchester United','Newcastle United'),
 ('1996-97','Manchester United','Newcastle United'),
 ('1997-98','Arsenal','Manchester United'),
 ('1998-99','Manchester United','Arsenal'),
 ('1999-00','Manchester United','Arsenal'),
 ('2000-01','Manchester United','Arsenal'),
 ('2001-02','Arsenal','Liverpool'),
 ('2002-03','Manchester United','Arsenal'),
 ('2003-04','Arsenal','Chelsea'),
 ('2004-05','Chelsea','Arsenal'),
 ('2005-06','Chelsea','Manchester United'),
 ('2006-07','Manchester United','Chelsea'),
 ('2007-08','Manchester United','Chelsea'),
 ('2008-09','Manchester United','Liverpool'),
 ('2009-10','Chelsea','Manchester United'),
 ('2010-11','Manchester United','Chelsea'),
 ('2011-12','Manchester City','Manchester United'),
 ('2012-13','Manchester United','Manchester City'),
 ('2013-14','Manchester City','Liverpool'),
 ('2014-15','Chelsea','Manchester City'),
 ('2015-16','Leicester City','Arsenal'),
 ('2016-17','Chelsea','Tottenham Hotspur'),
 ('2017-18','Manchester City','Manchester United'),
 ('2018-19','Manchester City','Liverpool'),
 ('2019-20','Liverpool','Manchester City'),
 ('2020-21','Manchester City','Manchester United'),
 ('2021-22','Manchester City','Liverpool'),
 ('2022-23','Manchester City','Arsenal'),
 ('2023-24','Manchester City','Arsenal'),
 ('2024-25','Liverpool','Arsenal'),
 ('2025-26','Arsenal','Manchester City'),
]

# (season, scorer, club, goals) — shared seasons are left out: a shared Golden
# Boot has no single answer, and three names is not a question.
SCORERS = [
 ('1992-93','Teddy Sheringham','Tottenham Hotspur',22),
 ('1993-94','Andy Cole','Newcastle United',34),
 ('1994-95','Alan Shearer','Blackburn Rovers',34),
 ('1995-96','Alan Shearer','Blackburn Rovers',31),
 ('1996-97','Alan Shearer','Newcastle United',25),
 ('1999-00','Kevin Phillips','Sunderland',30),
 ('2000-01','Jimmy Floyd Hasselbaink','Chelsea',23),
 ('2001-02','Thierry Henry','Arsenal',24),
 ('2002-03','Ruud van Nistelrooy','Manchester United',25),
 ('2003-04','Thierry Henry','Arsenal',30),
 ('2004-05','Thierry Henry','Arsenal',25),
 ('2005-06','Thierry Henry','Arsenal',27),
 ('2006-07','Didier Drogba','Chelsea',20),
 ('2007-08','Cristiano Ronaldo','Manchester United',31),
 ('2008-09','Nicolas Anelka','Chelsea',19),
 ('2009-10','Didier Drogba','Chelsea',29),
 ('2011-12','Robin van Persie','Arsenal',30),
 ('2012-13','Robin van Persie','Manchester United',26),
 ('2013-14','Luis Suarez','Liverpool',31),
 ('2014-15','Sergio Aguero','Manchester City',26),
 ('2015-16','Harry Kane','Tottenham Hotspur',25),
 ('2016-17','Harry Kane','Tottenham Hotspur',29),
 ('2017-18','Mohamed Salah','Liverpool',32),
 ('2019-20','Jamie Vardy','Leicester City',23),
 ('2020-21','Harry Kane','Tottenham Hotspur',23),
 ('2022-23','Erling Haaland','Manchester City',36),
 ('2023-24','Erling Haaland','Manchester City',27),
 ('2024-25','Mohamed Salah','Liverpool',29),
 ('2025-26','Erling Haaland','Manchester City',27),
]

CLUB = {
 'Manchester United':'مانشستر يونايتد','Aston Villa':'أستون فيلا',
 'Blackburn Rovers':'بلاكبيرن','Newcastle United':'نيوكاسل','Arsenal':'أرسنال',
 'Liverpool':'ليفربول','Chelsea':'تشيلسي','Manchester City':'مانشستر سيتي',
 'Leicester City':'ليستر سيتي','Tottenham Hotspur':'توتنهام',
 'Sunderland':'سندرلاند','Coventry City':'كوفنتري','Leeds United':'ليدز',
}

PLAYER = {
 'Teddy Sheringham':'تيدي شيرينغهام','Andy Cole':'آندي كول',
 'Alan Shearer':'آلان شيرر','Kevin Phillips':'كيفن فيليبس',
 'Jimmy Floyd Hasselbaink':'هاسلبينك','Thierry Henry':'تييري هنري',
 'Ruud van Nistelrooy':'فان نيستلروي','Didier Drogba':'ديدييه دروغبا',
 'Cristiano Ronaldo':'كريستيانو رونالدو','Nicolas Anelka':'نيكولا أنيلكا',
 'Robin van Persie':'فان بيرسي','Luis Suarez':'لويس سواريز',
 'Sergio Aguero':'سيرجيو أغويرو','Harry Kane':'هاري كين',
 'Mohamed Salah':'محمد صلاح','Jamie Vardy':'جيمي فاردي',
 'Erling Haaland':'إيرلينغ هالاند',
}
