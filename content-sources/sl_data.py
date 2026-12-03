# -*- coding: utf-8 -*-
# Saudi Pro League, read on 2026-11-29 from
# https://en.wikipedia.org/wiki/Saudi_Pro_League
# Seasons whose top scorer was shared (2003-04, 2008-09, 2011-12) carry a
# champion and a runner-up but no scorer: two names is not one answer.
SRC = 'https://en.wikipedia.org/wiki/Saudi_Pro_League'

# (season, champion, runner_up, scorer or None, scorer_club or None, goals or None)
SEASONS = [
 ('1990-91','Al-Shabab','Al-Nassr','Fahd Al-Mehallel','Al-Shabab',20),
 ('1991-92','Al-Shabab','Al-Ettifaq','Saeed Al-Owairan','Al-Shabab',16),
 ('1992-93','Al-Shabab','Al-Hilal','Sami Al-Jaber','Al-Hilal',18),
 ('1993-94','Al-Nassr','Al-Riyadh','Moussa Ndaw','Al-Hilal',15),
 ('1994-95','Al-Nassr','Al-Hilal','Fahd Al-Hamdan','Al-Riyadh',15),
 ('1995-96','Al-Hilal','Al-Ahli','Ohene Kennedy','Al-Nassr',14),
 ('1996-97','Al-Ittihad','Al-Hilal','Ahmed Bahja','Al-Ittihad',21),
 ('1997-98','Al-Hilal','Al-Shabab','Sulaiman Al-Hadaithy','Al-Najma',15),
 ('1998-99','Al-Ittihad','Al-Ahli','Obeid Al-Dosari','Al-Wehda',20),
 ('1999-00','Al-Ittihad','Al-Ahli','Hamzah Idris','Al-Ittihad',33),
 ('2000-01','Al-Ittihad','Al-Nassr','Paulo Silva','Al-Ettifaq',13),
 ('2001-02','Al-Hilal','Al-Ittihad','Sergio Ricardo','Al-Ittihad',16),
 ('2002-03','Al-Ittihad','Al-Ahli','Carlos Tenorio','Al-Nassr',15),
 ('2003-04','Al-Shabab','Al-Ittihad',None,None,None),
 ('2004-05','Al-Hilal','Al-Shabab','Mohammed Manga','Al-Shabab',15),
 ('2005-06','Al-Shabab','Al-Hilal','Essa Al-Mehyani','Al-Wehda',16),
 ('2006-07','Al-Ittihad','Al-Hilal','Godwin Attram','Al-Shabab',13),
 ('2007-08','Al-Hilal','Al-Ittihad','Nasser Al-Shamrani','Al-Shabab',18),
 ('2008-09','Al-Ittihad','Al-Hilal',None,None,None),
 ('2009-10','Al-Hilal','Al-Ittihad','Mohammad Al-Shalhoub','Al-Hilal',12),
 ('2010-11','Al-Hilal','Al-Ittihad','Nasser Al-Shamrani','Al-Shabab',17),
 ('2011-12','Al-Shabab','Al-Ahli',None,None,None),
 ('2012-13','Al-Fateh','Al-Hilal','Sebastian Tagliabue','Al-Shabab',19),
 ('2013-14','Al-Nassr','Al-Hilal','Nasser Al-Shamrani','Al-Hilal',21),
 ('2014-15','Al-Nassr','Al-Ahli','Omar Al Somah','Al-Ahli',22),
 ('2015-16','Al-Ahli','Al-Hilal','Omar Al Somah','Al-Ahli',27),
 ('2016-17','Al-Hilal','Al-Ahli','Omar Al Somah','Al-Ahli',24),
 ('2017-18','Al-Hilal','Al-Ahli','Ronnie Fernandez','Al-Fayha',13),
 ('2018-19','Al-Nassr','Al-Hilal','Abderrazak Hamdallah','Al-Nassr',34),
 ('2019-20','Al-Hilal','Al-Nassr','Abderrazak Hamdallah','Al-Nassr',29),
 ('2020-21','Al-Hilal','Al-Shabab','Bafetimbi Gomis','Al-Hilal',24),
 ('2021-22','Al-Hilal','Al-Ittihad','Odion Ighalo','Al-Hilal',24),
 ('2022-23','Al-Ittihad','Al-Nassr','Abderrazak Hamdallah','Al-Ittihad',21),
 ('2023-24','Al-Hilal','Al-Nassr','Cristiano Ronaldo','Al-Nassr',35),
 ('2024-25','Al-Ittihad','Al-Hilal','Cristiano Ronaldo','Al-Nassr',25),
 ('2025-26','Al-Nassr','Al-Hilal','Julian Quinones','Al-Qadsiah',33),
]

CLUB = {
 'Al-Shabab':'الشباب','Al-Nassr':'النصر','Al-Ettifaq':'الاتفاق','Al-Hilal':'الهلال',
 'Al-Riyadh':'الرياض','Al-Ahli':'الأهلي','Al-Ittihad':'الاتحاد','Al-Najma':'النجمة',
 'Al-Wehda':'الوحدة','Al-Fateh':'الفتح','Al-Fayha':'الفيحاء','Al-Qadsiah':'القادسية',
}

PLAYER = {
 'Fahd Al-Mehallel':'فهد المهلل','Saeed Al-Owairan':'سعيد العويران',
 'Sami Al-Jaber':'سامي الجابر','Moussa Ndaw':'موسى نداو',
 'Fahd Al-Hamdan':'فهد الحمدان','Ohene Kennedy':'أوهيني كينيدي',
 'Ahmed Bahja':'أحمد بهجة','Sulaiman Al-Hadaithy':'سليمان الحديثي',
 'Obeid Al-Dosari':'عبيد الدوسري','Hamzah Idris':'حمزة إدريس',
 'Paulo Silva':'باولو سيلفا','Sergio Ricardo':'سيرجيو ريكاردو',
 'Carlos Tenorio':'كارلوس تينوريو','Mohammed Manga':'محمد مانجا',
 'Essa Al-Mehyani':'عيسى المحياني','Godwin Attram':'جودوين أترام',
 'Nasser Al-Shamrani':'ناصر الشمراني','Mohammad Al-Shalhoub':'محمد الشلهوب',
 'Sebastian Tagliabue':'تاغليابوي','Omar Al Somah':'عمر السومة',
 'Ronnie Fernandez':'روني فرنانديز','Abderrazak Hamdallah':'عبدالرزاق حمدالله',
 'Bafetimbi Gomis':'باففتيمبي غوميس','Odion Ighalo':'أوديون إيغالو',
 'Cristiano Ronaldo':'كريستيانو رونالدو','Julian Quinones':'خوليان كينيونيس',
}
