# -*- coding: utf-8 -*-
# Ballon d'Or, read on 2026-11-29 from https://en.wikipedia.org/wiki/Ballon_d%27Or
# 2020 is absent: the award was not given that year (COVID-19). A year with no
# winner is not a question.
SRC = 'https://en.wikipedia.org/wiki/Ballon_d%27Or'
WINNERS = [
 (1990,'Lothar Matthaus','Inter Milan'),(1991,'Jean-Pierre Papin','Marseille'),
 (1992,'Marco van Basten','Milan'),(1993,'Roberto Baggio','Juventus'),
 (1994,'Hristo Stoichkov','Barcelona'),(1995,'George Weah','Milan'),
 (1996,'Matthias Sammer','Borussia Dortmund'),(1997,'Ronaldo','Inter Milan'),
 (1998,'Zinedine Zidane','Juventus'),(1999,'Rivaldo','Barcelona'),
 (2000,'Luis Figo','Real Madrid'),(2001,'Michael Owen','Liverpool'),
 (2002,'Ronaldo','Real Madrid'),(2003,'Pavel Nedved','Juventus'),
 (2004,'Andriy Shevchenko','Milan'),(2005,'Ronaldinho','Barcelona'),
 (2006,'Fabio Cannavaro','Real Madrid'),(2007,'Kaka','Milan'),
 (2008,'Cristiano Ronaldo','Manchester United'),(2009,'Lionel Messi','Barcelona'),
 (2010,'Lionel Messi','Barcelona'),(2011,'Lionel Messi','Barcelona'),
 (2012,'Lionel Messi','Barcelona'),(2013,'Cristiano Ronaldo','Real Madrid'),
 (2014,'Cristiano Ronaldo','Real Madrid'),(2015,'Lionel Messi','Barcelona'),
 (2016,'Cristiano Ronaldo','Real Madrid'),(2017,'Cristiano Ronaldo','Real Madrid'),
 (2018,'Luka Modric','Real Madrid'),(2019,'Lionel Messi','Barcelona'),
 (2021,'Lionel Messi','Paris Saint-Germain'),(2022,'Karim Benzema','Real Madrid'),
 (2023,'Lionel Messi','Inter Miami'),(2024,'Rodri','Manchester City'),
 (2025,'Ousmane Dembele','Paris Saint-Germain'),
]
CLUB = {
 'Inter Milan':'إنتر ميلان','Marseille':'مارسيليا','Milan':'ميلان','Juventus':'يوفنتوس',
 'Barcelona':'برشلونة','Borussia Dortmund':'بوروسيا دورتموند','Real Madrid':'ريال مدريد',
 'Liverpool':'ليفربول','Manchester United':'مانشستر يونايتد',
 'Paris Saint-Germain':'باريس سان جيرمان','Inter Miami':'إنتر ميامي',
 'Manchester City':'مانشستر سيتي',
}
PLAYER = {
 'Lothar Matthaus':'لوثار ماتيوس','Jean-Pierre Papin':'بابان','Marco van Basten':'فان باستن',
 'Roberto Baggio':'روبرتو باجيو','Hristo Stoichkov':'ستويتشكوف','George Weah':'جورج وياه',
 'Matthias Sammer':'ماتياس زامر','Ronaldo':'رونالدو','Zinedine Zidane':'زين الدين زيدان',
 'Rivaldo':'ريفالدو','Luis Figo':'لويس فيغو','Michael Owen':'مايكل أوين',
 'Pavel Nedved':'نيدفيد','Andriy Shevchenko':'شيفتشينكو','Ronaldinho':'رونالدينيو',
 'Fabio Cannavaro':'كانافارو','Kaka':'كاكا','Cristiano Ronaldo':'كريستيانو رونالدو',
 'Lionel Messi':'ليونيل ميسي','Luka Modric':'لوكا مودريتش','Karim Benzema':'كريم بنزيما',
 'Rodri':'رودري','Ousmane Dembele':'عثمان ديمبيلي',
}
