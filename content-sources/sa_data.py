# -*- coding: utf-8 -*-
# Serie A, read on 2026-11-29.
# 2004-05 is absent from the champions list: no title was awarded that season,
# it was revoked from Juventus. A question with no answer is not a question.
# Seasons whose Capocannoniere was shared are absent too, for the same reason
# as the Premier League: two names is not one answer.
SRC_TITLES = 'https://en.wikipedia.org/wiki/Serie_A'
SRC_SCORERS = 'https://en.wikipedia.org/wiki/List_of_Serie_A_top_scorers'

CHAMPIONS = [
 ('1990-91','Sampdoria'),('1991-92','AC Milan'),('1992-93','AC Milan'),
 ('1993-94','AC Milan'),('1994-95','Juventus'),('1995-96','AC Milan'),
 ('1996-97','Juventus'),('1997-98','Juventus'),('1998-99','AC Milan'),
 ('1999-00','Lazio'),('2000-01','Roma'),('2001-02','Juventus'),
 ('2002-03','Juventus'),('2003-04','AC Milan'),
 ('2005-06','Inter Milan'),('2006-07','Inter Milan'),('2007-08','Inter Milan'),
 ('2008-09','Inter Milan'),('2009-10','Inter Milan'),('2010-11','AC Milan'),
 ('2011-12','Juventus'),('2012-13','Juventus'),('2013-14','Juventus'),
 ('2014-15','Juventus'),('2015-16','Juventus'),('2016-17','Juventus'),
 ('2017-18','Juventus'),('2018-19','Juventus'),('2019-20','Juventus'),
 ('2020-21','Inter Milan'),('2021-22','AC Milan'),('2022-23','Napoli'),
 ('2023-24','Inter Milan'),('2024-25','Napoli'),('2025-26','Inter Milan'),
]

SCORERS = [
 ('1990-91','Gianluca Vialli','Sampdoria',19),
 ('1991-92','Marco van Basten','AC Milan',25),
 ('1992-93','Giuseppe Signori','Lazio',26),
 ('1993-94','Giuseppe Signori','Lazio',23),
 ('1994-95','Gabriel Batistuta','Fiorentina',26),
 ('1996-97','Filippo Inzaghi','Atalanta',24),
 ('1997-98','Oliver Bierhoff','Udinese',27),
 ('1998-99','Marcio Amoroso','Udinese',22),
 ('1999-00','Andriy Shevchenko','AC Milan',24),
 ('2000-01','Hernan Crespo','Lazio',26),
 ('2002-03','Christian Vieri','Inter Milan',24),
 ('2003-04','Andriy Shevchenko','AC Milan',24),
 ('2004-05','Cristiano Lucarelli','Livorno',24),
 ('2005-06','Luca Toni','Fiorentina',31),
 ('2006-07','Francesco Totti','Roma',26),
 ('2007-08','Alessandro Del Piero','Juventus',21),
 ('2008-09','Zlatan Ibrahimovic','Inter Milan',25),
 ('2009-10','Antonio Di Natale','Udinese',29),
 ('2010-11','Antonio Di Natale','Udinese',28),
 ('2011-12','Zlatan Ibrahimovic','AC Milan',28),
 ('2012-13','Edinson Cavani','Napoli',29),
 ('2013-14','Ciro Immobile','Torino',22),
 ('2015-16','Gonzalo Higuain','Napoli',36),
 ('2016-17','Edin Dzeko','Roma',29),
 ('2018-19','Fabio Quagliarella','Sampdoria',26),
 ('2019-20','Ciro Immobile','Lazio',36),
 ('2020-21','Cristiano Ronaldo','Juventus',29),
 ('2021-22','Ciro Immobile','Lazio',27),
 ('2022-23','Victor Osimhen','Napoli',26),
 ('2023-24','Lautaro Martinez','Inter Milan',24),
 ('2024-25','Mateo Retegui','Atalanta',25),
 ('2025-26','Lautaro Martinez','Inter Milan',17),
]

CLUB = {
 'Sampdoria':'سامبدوريا','AC Milan':'ميلان','Juventus':'يوفنتوس','Lazio':'لاتسيو',
 'Roma':'روما','Inter Milan':'إنتر ميلان','Napoli':'نابولي','Fiorentina':'فيورنتينا',
 'Atalanta':'أتلانتا','Udinese':'أودينيزي','Livorno':'ليفورنو','Torino':'تورينو',
}

PLAYER = {
 'Gianluca Vialli':'جانلوكا فيالي','Marco van Basten':'فان باستن',
 'Giuseppe Signori':'سيجنوري','Gabriel Batistuta':'باتيستوتا',
 'Filippo Inzaghi':'فيليبو إنزاغي','Oliver Bierhoff':'بيرهوف',
 'Marcio Amoroso':'أموروزو','Andriy Shevchenko':'شيفتشينكو',
 'Hernan Crespo':'كريسبو','Christian Vieri':'كريستيان فييري',
 'Cristiano Lucarelli':'لوكاريللي','Luca Toni':'لوكا توني',
 'Francesco Totti':'توتي','Alessandro Del Piero':'ديل بييرو',
 'Zlatan Ibrahimovic':'إبراهيموفيتش','Antonio Di Natale':'دي ناتالي',
 'Edinson Cavani':'كافاني','Ciro Immobile':'إيموبيلي',
 'Gonzalo Higuain':'هيغوايين','Edin Dzeko':'دجيكو',
 'Fabio Quagliarella':'كوالياريلا','Cristiano Ronaldo':'كريستيانو رونالدو',
 'Victor Osimhen':'أوسيمين','Lautaro Martinez':'لاوتارو مارتينيز',
 'Mateo Retegui':'ريتيغي',
}
