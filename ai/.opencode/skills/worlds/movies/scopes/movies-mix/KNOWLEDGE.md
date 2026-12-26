# Scope Knowledge Profile: movies-mix

## Identity / Boundaries
Defines exactly what belongs in movies-mix and what crosses into other scopes.

## Experience-Native Knowledge
What fans of movies-mix know from playing/watching, not from reading wikis.

## Strong Content Territories
Strong: Iconic quotes, signature props, visual cinematography.

## Weak / Boring Territories
Weak: Box office numbers and exact release years.

## Evidence Opportunities
Where to find the best IMAGE / AUDIO / TEXT for movies-mix.

## Terminology / Aliases
Canonical names and acceptable variants for movies-mix.

## Ambiguity Traps
Common pitfalls (e.g., remakes, reboots, localized names) specific to movies-mix.

## Scope-Specific Taste
Questions must feel like a satisfying movies-mix moment.

### Legacy Taxonomy Data:
# Movies Mix Knowledge

## Identity and Vocabulary

Mixed film pool: each item must be answerable from one flagship fact about the
named film — the film itself is part of the answer space.

## Safe Entity Sets

- Action/adventure: Indiana Jones (Indiana Jones, the whip, the Ark), James
  Bond (Bond, the Aston Martin, M), Terminator (the T-800, "I'll be back").
- Sci-fi: Star Wars (Luke, Vader, the Death Star, lightsabers), The Matrix
  (Neo, the red pill, Zion), Avatar (Pandora, the Na'vi, the Tree of Souls),
  Back to the Future (Marty, Doc, the DeLorean, 88 mph), Inception (the totem,
  dream levels).
- Thriller/horror: Jaws (the shark, Amity), The Silence of the Lambs
  (Hannibal Lecter, Clarice), Alien (the xenomorph, Ripley, the Nostromo).
- Drama/classic: The Godfather (Don Vito Corleone, the horse's head, the
  wedding), Titanic (the ship, the iceberg, Jack and Rose), Forrest Gump.
- Comedy: Home Alone (Kevin, the McCallisters, the traps), Ghostbusters (the
  ghosts, the proton packs, "Who you gonna call?").
- Epic fantasy: The Lord of the Rings (the One Ring, Frodo, Gandalf, Mordor),
  Pirates of the Caribbean (Jack Sparrow, the Black Pearl, Davy Jones).

## Stable Classifications

Character-to-film, prop-to-film, and quote-to-film associations are
deterministic and safe when the film is named or clearly implied.

## Ambiguity and Sources

Cross-franchise confusion, spoilers, and quote attribution are high risk.
Keep franchise diversity broad; do not let one franchise dominate a pool.
Prefer official film material. Record a spoiler endpoint with every unstable
claim.

## Films in this Scope

كل فيلم هنا يُسأل في سكوب **أفلام عالمية** بس، وما ينسأل في أي سكوب ثاني من عالم الأفلام.

```akwaan-films
{
  "scope": "movies.movies-mix",
  "films": [
    "Inception",
    "Interstellar",
    "The Prestige",
    "Oppenheimer",
    "Pulp Fiction",
    "Kill Bill",
    "Django Unchained",
    "Inglourious Basterds",
    "The Wolf of Wall Street",
    "Goodfellas",
    "The Departed",
    "Taxi Driver",
    "Jaws",
    "E.T. the Extra-Terrestrial",
    "Saving Private Ryan",
    "Schindler's List",
    "Jurassic Park",
    "The Matrix",
    "Titanic",
    "The Godfather",
    "Avatar",
    "Gladiator",
    "The Fast and the Furious",
    "John Wick",
    "Mission: Impossible",
    "Fight Club",
    "Forrest Gump",
    "The Shawshank Redemption",
    "Parasite",
    "Dune",
    "Star Wars",
    "Top Gun",
    "Top Gun: Maverick",
    "Home Alone",
    "Back to the Future",
    "300",
    "The Terminator",
    "Scarface",
    "Taken",
    "The Truman Show",
    "Cast Away",
    "Catch Me If You Can",
    "Men in Black",
    "The Martian",
    "Night at the Museum",
    "The Terminal",
    "Transformers",
    "Terminator 2: Judgment Day",
    "The Empire Strikes Back",
    "Raiders of the Lost Ark",
    "A Quiet Place",
    "World War Z",
    "Saw",
    "Captain Phillips",
    "The Hunger Games",
    "Léon: The Professional",
    "The Irishman",
    "Phone Booth",
    "Rocky",
    "Rambo",
    "Final Destination",
    "James Bond",
    "The Phantom Menace",
    "The Lost World: Jurassic Park"
  ]
}
```

## Researched banks (2026-12-20)

عوائل نصية من حقائق مبحوثة، وكل حقيقة لها مصدرين مستقلين. كل سؤال وخياراته ورقمه من `bank` بالحرف، والمصادر والمستبعد في `content-sources/movies/movies-mix/` (`DATA.md`). كل سؤال عن شي ينشاف في الفيلم نفسه، وبدون حرق. كل قالب ينوقف لحاله بـ`"status": "paused"`.

### ليش سواها؟ › ليش سواها؟ (`mix-why` › `motive`)

| السؤال | الجواب | باقي الخيارات |
|---|---|---|
| في «Home Alone»، ليش العايلة قامت متأخرة يوم السفر؟ | انقطعت الكهرباء بالليل | ضبطوا المنبه على وقت غلط · كيفن طفّى المنبه · سهروا يجهزون الشنط |
| في «Avatar»، وش اللي خلّى نيتيري تاخذ جيك لقبيلتها بدل ما تتركه بالغابة؟ | بذور الشجرة المقدسة نزلت عليه | عرفت إنه يتكلم لغة قبيلتها · أبوها طالب أسير من البشر · أنقذها من وحوش الغابة بالليل |
| في «300»، ليش ليونايدس رفض يضم الأحدب إفيالتس لجيشه؟ | ما يقدر يرفع درعه | أكبر من العمر المسموح · أبوه هرب من سبارتا · ما تدرب مع الجيش |
| في «Men in Black»، ليش ويل سميث أطلق على مجسّم البنت الصغيرة وترك الوحوش؟ | كتبها أكبر من عمرها | عيونها ما كانت ترمش · كانت تخبي سلاح وراها · ظلها كان ظل وحش |
| في «The Truman Show»، ليش المخرج رتّب مشهد غرق أبو ترومان بالبحر؟ | عشان ترومان يخاف من البحر | عشان ترتفع نسبة المشاهدة · عشان الممثل طلب يترك الدور · عشان ترومان يتعلق بأمه |
| في أول «Star Wars»، عم لوك اختار روبوت أحمر. وش خلّاه يغيّره وياخذ R2-D2؟ | الأحمر خرب وهم ماشين | سعر الأحمر طلع أغلى · لوك شاف الرسالة السرية · البايع رفض يبيع الأحمر |
| في «Top Gun: Maverick»، وش اللي سواه مافريك وخلّى روستر شايل عليه من سنين؟ | وقف أوراق قبوله بالأكاديمية | طرده من أول تدريب معه · ما حضر عزاء أبوه · أعطى مكانه بالمهمة لطيار ثاني |
| في «Night at the Museum»، ليش هيكل الديناصور كان يلاحق الحارس لاري؟ | يبيه يرمي له العظمة | يبي يطلع من باب المتحف · يحسبه سرق بيضته · يدور اللوح الذهبي |
| في «Dune»، وش كان يقصد زعيم الصحراء ستيلجار يوم تفل قدام الدوق؟ | يحترمه ويهديه من مويته | يتحداه لقتال بالسكاكين · يرفض وجوده بأرضه · يحذره من موية مسمومة |
| في «The Martian»، وش خلّى الطاقم يقلع ويترك مارك على المريخ؟ | جهاز بدلته وقف يعطي نبضه | طلب منهم يقلعون بدونه · الصاروخ ما يكفي الكل · ناسا أمرتهم يتركونه ويرجعون |
| في «Oppenheimer»، وزير الحرب شال مدينة كيوتو من القائمة. وش السبب الشخصي اللي قاله؟ | قضى فيها شهر العسل | ولده يدرس فيها · اشتغل سفير فيها سنتين · زوجته مولودة فيها |

### ليش سواها؟ › كيف سواها؟ (`mix-why` › `plan`)

| السؤال | الجواب | باقي الخيارات |
|---|---|---|
| في «Cast Away»، بوش خلع تشاك ضرسه اللي يوجعه؟ | شفرة حذاء تزلج وحجر | خيط مربوط بصخرة طايحة · صدفة حادة وعصا خشب · سلك شريط فيديو وغصن |
| في «Cast Away»، من وين جاب تشاك الشراع يوم بنى الطوف؟ | قطعة من حمام متنقل | باب الطيارة الطايحة · مظلة نجاة من الطيارة · أكياس الطرود المخيطة |
| في «Catch Me If You Can»، المحقق هانراتي دخل على فرانك بالفندق. كيف فرانك طلع منها؟ | قال إنه عميل حكومي مثله | قال إنه موظف صيانة بالفندق · نط من شباك الغرفة · طلع بلبس طيار |
| في «E.T.‎»، كيف إليوت أقنع أمه إنه مريض عشان يغيب عن المدرسة؟ | سخّن ميزان الحرارة باللمبة | حط ميزان الحرارة بكوب شاي · رسم حبوب حمرا على وجهه · شرب موية مالحة |
| في «E.T.‎»، كيف الأخوان طلّعوا إي تي من البيت قدام أمهم؟ | غطوه بشرشف كأنه أختهم | خبوه بسلة الدراجة · حطوه بعربة الحلوى · لبسوه بدلة رائد فضاء |
| في «Parasite»، كيف عائلة كيم خلّت الأم تطرد مدبرة المنزل؟ | استغلوا حساسيتها من الخوخ | خبوا ساعة مسروقة داخل شنطتها · كسروا تحفة واتهموها · زوروا رسالة بخطها |
| في «Terminator 2»، كيف المدمّر كشف على التلفون إن أم جون البديلة مزيفة؟ | سأل عن الكلب باسم غلط | سألها عن عيد ميلاد جون · طلب منها كلمة السر · سمع صوت معدن بالخلفية |
| في «Back to the Future»، كيف مارتي أجبر أبوه الشاب جورج يعزم لورين للحفلة؟ | زاره بالليل كأنه كائن فضائي | زوّر رسالة حب باسم لورين الشابة · قال له إنه ولده · هدده يقول لبيف |
| في «Jurassic Park»، وين نيدري خبّى أجنة الديناصورات عشان يهربها؟ | علبة رغوة حلاقة | ترمس قهوة معدني · علبة مشروب غازي · كشاف يد كبير |
| في «The Truman Show»، كيف ترومان كان يحاول يرجّع شكل وجه سيلفيا؟ | يجمع قصاصات من المجلات | يرسمها على ورق شغله · يدور صورتها بألبوم الجامعة · يوصفها لرسام بالشارع |
| في «The Terminal»، كيف فيكتور جمع أول فلوس ياكل فيها بالمطار؟ | يرجّع عربات الشنط | يغسل صحون المطعم · يترجم للمسافرين · يلمّع أحذية المسافرين |
| في «The Terminal»، كيف فيكتور علّم نفسه الإنجليزي؟ | قارن دليل سياحي بلغتين | ردد إعلانات المطار · حفظ لوحات المحلات · تعلم من عامل النظافة العجوز |
| في «The Empire Strikes Back»، كيف هان سولو انسحب من أسطول الإمبراطورية وهو لاصق بسفينتهم؟ | طفا مع نفاياتهم المرمية | لبس هو وليا بدل جنودهم · أرسل لهم إشارة استسلام مزيفة · عطّل الرادار وطار عكسهم |
| في «Forrest Gump»، من وين جاب فورست فلوس قارب الجمبري؟ | إعلان لمضارب بنق بونق | مكافأة وسام الشجاعة بالحرب · ورث من عايلة بوبا · راتبه من فريق الكرة |
| في «Home Alone»، كيف كيفن أوهم الحرامية إن البيت فيه حفلة؟ | حرّك مجسمات ورا الشبابيك | عزم عيال الحارة كلهم عنده · شغّل تلفزيون بكل غرفة · وقف سيارات قدام البيت |
| في «Inception»، كيف سايتو ضمن للفريق مقصورة الطيارة مع فيشر؟ | اشترى شركة الطيران | حجز كل المقاعد · رشى طاقم الطيارة · جاب لهم طيارته الخاصة |

### وش صار بعدها؟ › وش صار بعدها؟ (`mix-moments` › `next-move`)

| السؤال | الجواب | باقي الخيارات |
|---|---|---|
| في أول فيلم «Indiana Jones»، رجال استعرض بسيفه قدامه بالسوق. وش سوى إندي؟ | طلّع مسدسه وأطلق | سحب السيف بالكرباج · أخذ سيف من البسطة · رمى عليه سلة فواكه |
| في «The Empire Strikes Back»، هان سولو خبّى مركبته بكهف داخل كويكب. وش طلع الكهف؟ | جوف دودة عملاقة | قاعدة سرية للإمبراطورية · فوهة بركان نشط · مقبرة سفن قديمة |
| في «The Empire Strikes Back»، لوك كان بيموت من البرد بالثلج. وش سوى هان سولو؟ | دخّله ببطن حيوان ميت | حفر له حفرة بالثلج · ولّع نار بسيف الليزر · غطاه بجناح مركبة |
| في «The Shawshank Redemption»، آندي لقى أسطوانات مع كتب المكتبة. وش سوى؟ | شغّل أوبرا للسجن كله | خبّاها عن الحراس · باعها لواحد من المساجين · أهداها للمساجين القدام |
| في «Jaws»، الناس هربوا من زعنفة قرش بعيد الاستقلال الأمريكي. وش طلعت؟ | زعنفة مزيفة مع ولدين | دلفين صغير ضايع · لوح تزلج مقلوب · غواص من الشرطة |

### وش صار بعدها؟ › التفصيلة الغريبة (`mix-moments` › `odd-detail`)

| السؤال | الجواب | باقي الخيارات |
|---|---|---|
| في «Titanic»، من وين جاب جاك بدلة عشاء الدرجة الأولى؟ | مولي جابتها لولدها وسلّفته | روز أخذتها من دولاب كال · خيّطها خياط السفينة · استعارها من نادل السفينة |
| في «Titanic»، وش العذر اللي قالته روز عن وقفتها عند سور السفينة؟ | كانت تبي تشوف المراوح | كانت تبي تشوف الدلافين · طاح عقدها وحاولت تلحقه · داخت من هزة السفينة |
| في «The Matrix»، كيف وصل لنيو الجوال اللي كلّمه منه مورفيوس بالدوام؟ | بظرف مع مندوب توصيل | لقاه بدرج مكتبه · أعطته ترينيتي بالمصعد · كان داخل كتاب مجوف |
| في «The Truman Show»، وش كان غريب بالمطر اللي خلّى ترومان يشك؟ | ينزل عليه هو بس | ينزل بنفس الساعة يومياً · طعمه مالح مثل البحر · يوقف إذا رفع راسه |
| في «Men in Black»، الحشرة لبست جلد المزارع إدغار ودخلت البيت. وش طلبت من زوجته؟ | موية مليانة سكر | لحم ني من الثلاجة · حليب دافي بعسل · بيض بقشره |
| في «Forrest Gump»، فورست الصغير هو السبب بحركة مشهورة لإلفيس. وش كان أصلها؟ | رقصه بدعامات رجوله | ركضه من المتنمرين · جلسته على الكرسي · طريقته بلعب البنق بونق |
| في «Back to the Future»، ليش لورين الشابة كانت تنادي مارتي «كالفن كلاين»؟ | قرته على ملابسه الداخلية | قال لها إنه اسمه · يشبه عارض مشهور · لقته مكتوب ببطاقة محفظته |

### قانون الفيلم › وش القانون؟ (`mix-rules` › `world-rule`)

| السؤال | الجواب | باقي الخيارات |
|---|---|---|
| في «The Matrix»، نيو شاف نفس القطة تمر مرتين. وش يعني هذا عندهم؟ | المصفوفة تغيّر فيها شي | أحد يراقبهم من بعيد · نيو بدأ يصحى · باقي دقايق ويوصل الوكلاء |
| في «John Wick»، وش أهم قانون بفندق الكونتيننتال؟ | ممنوع أي شغل اغتيال داخله | ممنوع تدخل بسلاحك · ممنوع تكشف اسمك الحقيقي · ممنوع تجلس فيه أكثر من ليلة |
| في «The Terminator»، ليش اللي يسافر بالزمن يوصل بدون ملابس ولا سلاح؟ | الآلة تنقل الأنسجة الحية بس | الحرارة تحرق أي شي معه · عشان ما يغيّر الماضي · الوزن الزايد يعطّل آلة السفر بالزمن |
| في «Terminator 2»، الروبوت السائل يتشكل بأي شي تقريباً. وش اللي ما يقدر يصيره؟ | آلة فيها قطع متحركة | شخص لمسه قبل شوي · بلاط أرضية المكان · سكين طويلة بيده |
| في «Dune»، كيف لازم تمشي بالصحراء عشان ما تجيك الدودة؟ | بخطوات ما لها إيقاع | بخطوات سريعة وخفيفة · حافي على أطراف رجولك · بخط مستقيم بعيد عن الصخور |
| في «Night at the Museum»، وش يصير للمعروض لو طلعت عليه الشمس وهو برا المتحف؟ | يتحول لغبار | يرجع تمثال مكانه · يصير إنسان للأبد · ينسى كل اللي صار |
| في «Inception»، الموت بالحلم يصحّيك. بس وش يصير لو أنت تحت المخدر القوي؟ | تنزل لعالم أعمق وتضيع | تموت بالواقع بعد · تنتقل لحلم زميلك · ينعاد الحلم من أوله |

### قانون الفيلم › وش سر الغرض؟ (`mix-rules` › `object-secret`)

| السؤال | الجواب | باقي الخيارات |
|---|---|---|
| في أول فيلم «Indiana Jones»، وش الغلط بنسخة الميدالية اللي مع الألمان؟ | ناقصها كلام الوجه الثاني | منقوشة بالمقلوب · أصغر من الأصلية · حجرها ما يعكس ضوء الشمس |
| في «Transformers»، ليش الروبوتات كلها تبي نظارة جد سام؟ | انطبع عليها مكان المكعب | عدستها تكشف المتخفين · مصنوعة من معدن كوكبهم · تشغّل قائدهم المتجمد |
| في أول «Mission: Impossible»، وش سر العلكة اللي مع إيثان هنت؟ | متفجرات مخفية | جهاز تنصت صغير · منوّم سريع · مفتاح يتشكل بالقفل |
| في «Dune»، وش أهم وظيفة لبدلة أهل الصحراء؟ | ترجّع عرقك موية تشربها | تخفي صوتك عن ديدان الرمل · تصد ضربات السكاكين · تكشف لك مكان البهار |

### أرقام من الشاشة › كم العدد؟ (`mix-numbers` › `how-many`)

| السؤال | الجواب | المؤشر |
|---|---|---|
| في «Forrest Gump»، كم قارورة «دكتور بيبر» شرب فورست قبل ما يقابل الرئيس؟ | 15 قارورة | 0 إلى 40 |
| في «Home Alone»، كم شخص كان بالبيت ليلة السفر على كلام الأم؟ | 15 شخص | 0 إلى 40 |
| في «Dune»، الدودة قربت من الحصّادة والدوق يبي ينقذ طاقمها. كم واحد كانوا؟ | 21 شخص | 0 إلى 40 |
| في «Jaws»، كم قدم قدّر الصياد كوينت طول القرش أول ما طلع جنب القارب؟ | 25 قدم | 0 إلى 40 |

### أرقام من الشاشة › كم سنة؟ (`mix-numbers` › `how-old-long`)

| السؤال | الجواب | المؤشر |
|---|---|---|
| في «The Shawshank Redemption»، كم سنة ظل آندي يرسل خطابات لين جته كتب المكتبة؟ | 6 سنة | 0 إلى 90 |
| في «Interstellar»، نزلوا كوكب الموج فترة قصيرة. كم سنة مرت على زميلهم بالمركبة؟ | 23 سنة | 0 إلى 90 |
| في «The Truman Show»، كم سنة لهم يصورون ترومان بدون ما يدري؟ | 30 سنة | 0 إلى 90 |
| في «The Shawshank Redemption»، كم سنة لأمين المكتبة العجوز بروكس بالسجن على كلام ريد؟ | 50 سنة | 0 إلى 90 |
| في «Titanic»، كم سنة مرت على الغرق لما روز العجوز حكت القصة؟ | 84 سنة | 0 إلى 90 |

### أرقام من الشاشة › كم الوقت؟ (`mix-numbers` › `how-days-hours`)

| السؤال | الجواب | المؤشر |
|---|---|---|
| في «World War Z»، جيري عدّ بأول الفيلم كم ياخذ المعضوض لين يتحول. كم ثانية؟ | 12 ثانية | 0 إلى 160 |
| في «The Martian»، كم يوم كان مخطط للمهمة على سطح المريخ قبل العاصفة؟ | 31 يوم | 0 إلى 160 |
| في «Jurassic Park»، كم ساعة تقدر حافظة نيدري تبرّد الأجنة المسروقة؟ | 36 ساعة | 0 إلى 160 |
| في «A Quiet Place»، أول مشهد بالبقالة المهجورة كان باليوم كم من الكارثة؟ | 89 يوم | 0 إلى 160 |
| في «Taken»، كم ساعة قالوا لبراين إن قدامه عشان يلقى بنته؟ | 96 ساعة | 0 إلى 160 |
| في «Gladiator»، كم يوم ألعاب أمر فيها الإمبراطور الجديد كومودوس بروما؟ | 150 يوم | 0 إلى 160 |

### أرقام من الشاشة › كم بالضبط؟ (`mix-numbers` › `how-far-much`)

| السؤال | الجواب | المؤشر |
|---|---|---|
| في «Titanic»، كم دولار كان كال بيعطي جاك أول شي لأنه أنقذ روز؟ | 20 دولار | 0 إلى 100 |
| في «Titanic»، كم قيراط كانت الألماسة الزرقاء اللي أهداها كال لروز؟ | 56 قيراط | 0 إلى 100 |
| في «Forrest Gump»، كم كانت درجة ذكاء فورست يوم أمه سجلته بالمدرسة؟ | 75 درجة | 0 إلى 100 |
| في «Interstellar»، كوبر سأل الروبوت تارس أول مرة عن نسبة صراحته. كم بالمية قال؟ | 90 % | 0 إلى 100 |

## Family matrix

كل عائلة في الكتالوج لها سطر هنا، وفي `SCOPE.md` و`KNOWLEDGE.md` مع بعض؛ إذا نقص سطر السكوب كامل ما يتحمّل (PARITY_DRIFT).

| # | Family | Arabic | القطها | اقرأ خصمك | مين أقرب | القنبلة | Answer Modes |
|---|---|---|---|---|---|---|---|
| 1 | `five-clue-movie-ladder` | خمسة أدلة على الفيلم | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | `laqatha` |
| 2 | `iconic-scene-decision` | وش صار في المشهد؟ (موقوفة) | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | `multiple_choice` |
| 3 | `prop-power-rule` | الأداة والقوة والقاعدة (موقوفة) | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | `multiple_choice` |
| 4 | `actor-or-voice` | مين الممثل أو الصوت؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | `multiple_choice` |
| 5 | `secret-identity-alias` | الهوية الحقيقية واللقب (موقوفة) | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | `multiple_choice` |
| 6 | `odd-movie-out` | الفيلم الدخيل | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | `multiple_choice` |
| 7 | `character-colour-recall` | تذكّر اللون | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | `closest` |
| 8 | `movie-timeline` | وين يقع على الخط؟ (موقوفة) | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | `closest` |
| 9 | `voice-mimic` | تقليد الصوت | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | `closest` |
| 10 | `oscar-count` | كم أوسكار؟ | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | `closest` |
| 11 | `movie-from-image` | وش اسم الفيلم؟ | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | `match` |
| 12 | `character-face` | مين هذي الشخصية؟ | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | `match` |
| 13 | `iconic-prop` | وش اسم هالغرض؟ | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | `match` |
| 14 | `quote-missing-word` | الكلمة الناقصة | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | `match` |
| 15 | `quote-to-movie` | من أي فيلم؟ | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | `match` |
| 16 | `mix-why` | ليش سواها؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | `multiple_choice` |
| 17 | `mix-moments` | وش صار بعدها؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | `multiple_choice` |
| 18 | `mix-rules` | قانون الفيلم | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | `multiple_choice` |
| 19 | `mix-numbers` | أرقام من الشاشة | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | `closest` |
| 20 | `who-said` | مين قالها؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | `multiple_choice` |
| 21 | `which-part` | في أي جزء؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | `multiple_choice` |
| 22 | `character-age` | كم عمره في الفيلم؟ | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | `closest` |
| 23 | `series-count` | كم جزء نزل؟ | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | `closest` |
| 24 | `film-length` | كم مدته؟ | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | `closest` |
| 25 | `film-in-drawings` | الفيلم بالرسمات | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | `match` |
| 26 | `whose-shadow` | ظل مين؟ | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | `match` |

## Machine-Readable Family Catalog

عوائل سكوب **أفلام عالمية (`movies.movies-mix`)** على لوح عالم الأفلام: القطها (التوقيع) واقرأ خصمك ومين أقرب والقنبلة. اختيارات المالك 2026-12-14: القنبلة خمس عوائل (صورة «وش اسم الفيلم؟» من قرار 2026-12-11، والوجه، والغرض، وبطاقتين نصيتين)، واقرأ خصمك خمس عوائل. البطاقتين النصيتين موقوفتين لين يجي بنكهم المتحقق. مقاطع تقليد الصوت من يوتيوب (`audioSource: game-youtube`): المراجع يختار المقطع وثانية البداية.

```akwaan-families
{
  "version": 1,
  "scope": "movies.movies-mix",
  "audioSource": "game-youtube",
  "families": [
    {
      "familyKey": "five-clue-movie-ladder",
      "name": "خمسة أدلة على الفيلم",
      "description": "فيلم من الأفلام العالمية الكبيرة اللي يعرفها الكل خارج السكوبات الثلاثة الثانية بخمسة أدلة متدرجة (5→1 نقاط): الأول تفصيلة يعرفها المتابع بس، والأخير وصف واضح. كل دليل 8 كلمات أو أقل، ولا كلمة من اسم الفيلم في الأدلة 1–4، وصورة وحدة على الأكثر (الأفضل في الدليل 4). الجواب اسم الفيلم: العنوان العربي اللي يعرفه اللاعبون أول، ثم الإنجليزي، ثم كل كتابة معقولة. بدون حرق: لا موت متأخر ولا كشف هوية ولا نهاية فيلم. المحرك ما يولّد القطها للحين؛ عناصرها تنضاف يدويًا.",
      "playerSolve": "التقط الفيلم من أصعب دليل تقدر عليه قبل خصمك.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "HIGH",
      "mechanicFit": {
        "laqatha": "EXCELLENT",
        "read-your-opponent": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE"
      },
      "answerModes": [
        "laqatha"
      ],
      "status": "active",
      "variants": [
        {
          "key": "movie-ladder",
          "name": "سلّم الأدلة",
          "brief": "خمسة أدلة عن فيلم واحد من الأصعب للأسهل"
        }
      ],
      "capacity": 120
    },
    {
      "familyKey": "iconic-scene-decision",
      "name": "وش صار في المشهد؟",
      "description": "مشهد حقيقي معروف من الأفلام العالمية الكبيرة اللي يعرفها الكل خارج السكوبات الثلاثة الثانية، والسؤال عن اللي صار فيه أو القرار اللي أخذته الشخصية. أربع خيارات، ثلاث منها معقولة لكنها غلط. بدون حرق: لا موت متأخر ولا كشف هوية ولا نهاية فيلم.",
      "playerSolve": "تذكّر المشهد وش صار فيه بالضبط.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "HIGH",
      "mechanicFit": {
        "laqatha": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "closest": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "status": "paused",
      "pausedReason": "Owner review 2026-12-26: مكررة مع «وش صار بعدها؟».",
      "variants": [
        {
          "key": "what-happened",
          "name": "وش صار؟",
          "brief": "حدث مشهور في مشهد معروف"
        },
        {
          "key": "character-choice",
          "name": "وش سوّت الشخصية؟",
          "brief": "قرار أو تصرف شخصية في مشهد مشهور"
        }
      ],
      "capacity": 100
    },
    {
      "familyKey": "prop-power-rule",
      "name": "الأداة والقوة والقاعدة",
      "description": "أداة أو سلاح أو قوة أو قاعدة من قواعد عالم الفيلم في الأفلام العالمية الكبيرة اللي يعرفها الكل خارج السكوبات الثلاثة الثانية (مثل أحجار اللانهاية، أو تعويذة، أو قاعدة من قواعد اللعبة). الجواب ثابت على الشاشة ومو تأويل.",
      "playerSolve": "اربط الأداة أو القوة بصاحبها أو بقاعدتها.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "HIGH",
      "mechanicFit": {
        "laqatha": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "closest": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "status": "paused",
      "pausedReason": "Owner review 2026-12-26: مكررة مع «قانون الفيلم».",
      "variants": [
        {
          "key": "whose-item",
          "name": "حق مين؟",
          "brief": "الأداة أو السلاح أو القوة وصاحبها"
        },
        {
          "key": "world-rule",
          "name": "قاعدة العالم",
          "brief": "قاعدة ثابتة من قواعد عالم الفيلم"
        }
      ],
      "capacity": 100
    },
    {
      "familyKey": "actor-or-voice",
      "name": "مين الممثل أو الصوت؟",
      "description": "شخصية أيقونية من الأفلام العالمية الكبيرة اللي يعرفها الكل خارج السكوبات الثلاثة الثانية ومين مثّلها. ثنائيات الممثل والدور المعروفة عند الكل، والخيارات ممثلين من نفس النوع والجيل.",
      "playerSolve": "تذكّر وجه أو صوت الشخصية.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "HIGH",
      "mechanicFit": {
        "laqatha": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "closest": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "status": "active",
      "variants": [
        {
          "key": "who-plays",
          "name": "مين الممثل؟",
          "brief": "الشخصية ومين مثّلها"
        }
      ],
      "capacity": 100
    },
    {
      "familyKey": "secret-identity-alias",
      "name": "الهوية الحقيقية واللقب",
      "description": "لقب أو اسم حركي أو هوية سرية لشخصية من الأفلام العالمية الكبيرة اللي يعرفها الكل خارج السكوبات الثلاثة الثانية واسمها الحقيقي، أو العكس. الهوية معروفة من أول الفيلم، ومو كشف متأخر. بدون حرق: لا موت متأخر ولا كشف هوية ولا نهاية فيلم.",
      "playerSolve": "اربط اللقب بالاسم الحقيقي.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "HIGH",
      "mechanicFit": {
        "laqatha": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "closest": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "status": "paused",
      "pausedReason": "Owner review 2026-12-26: ما تناسب إلا أفلام الأبطال، وطلعت أسئلة غريبة.",
      "variants": [
        {
          "key": "alias-to-name",
          "name": "وش اسمه الحقيقي؟",
          "brief": "اللقب في السؤال والاسم الحقيقي في الخيارات"
        },
        {
          "key": "name-to-alias",
          "name": "وش لقبه؟",
          "brief": "الاسم الحقيقي في السؤال واللقب في الخيارات"
        }
      ],
      "capacity": 80
    },
    {
      "familyKey": "odd-movie-out",
      "name": "الفيلم الدخيل",
      "description": "أربعة أفلام من الأفلام العالمية الكبيرة اللي يعرفها الكل خارج السكوبات الثلاثة الثانية، ثلاثة يشتركون في مخرج أو ممثل أو سلسلة أو استوديو، وواحد دخيل. الصفة ثابتة ومتفق عليها.",
      "playerSolve": "دوّر الصفة اللي تجمع الثلاثة.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "HIGH",
      "mechanicFit": {
        "laqatha": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "closest": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "status": "active",
      "variants": [
        {
          "key": "odd-one-out",
          "name": "الدخيل",
          "brief": "ثلاثة يشتركون في صفة وواحد لا"
        }
      ],
      "capacity": 80
    },
    {
      "familyKey": "character-colour-recall",
      "name": "تذكّر اللون",
      "description": "تُعرض لقطة أصلية من الفيلم فيها القطعة المطلوبة بالألوان 3 ثوانٍ ثم تتحول أبيض وأسود، ويختار اللاعبون درجة لونها على دائرة الألوان 0..360°. القطعة: قطعة مشبّعة اللون (سيف ضوئي، حبة الماتريكس الحمراء أو الزرقاء، سيارة، زي). ممنوع الأسود والأبيض والرمادي والبني الباهت، وممنوع ذكر اسم اللون في السؤال، وما يكون في السكوب أكثر من سؤال أحمر واحد. الصورة يجيبها المحرك، لا رسمة ولا جسم عام، والسؤال يسمّي القطعة في الصورة. المحرك يقيس درجة اللون من الصورة المجلوبة (D-134).",
      "playerSolve": "ثبّت لون القطعة خلال 3 ثوانٍ ثم اختر أقرب درجة لها.",
      "modality": "image",
      "evidenceType": "image",
      "closestSliderMode": "colour-hue",
      "scalability": "HIGH",
      "mechanicFit": {
        "laqatha": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "closest": "EXCELLENT",
        "bomb": "DO_NOT_FORCE"
      },
      "answerModes": [
        "closest"
      ],
      "status": "active",
      "variants": [
        {
          "key": "signature-colour",
          "name": "اللون المميز",
          "brief": "لون قطعة مشبّعة مميزة في لقطة أصلية",
          "closestSliderMode": "colour-hue"
        }
      ],
      "capacity": 60,
      "imageAcquisition": "retrieve"
    },
    {
      "familyKey": "movie-timeline",
      "name": "وين يقع على الخط؟",
      "description": "موضع فيلم من الأفلام العالمية الكبيرة اللي يعرفها الكل خارج السكوبات الثلاثة الثانية على خط زمني بين فيلمين أيقونيين من السكوب (مثل «The Godfather» و«Dune»)، بدون أي سنة أو رقم في السؤال: «وين يقع فيلم [X] بين [فيلم قديم] و[فيلم حديث]؟». سنة صدور الفيلم ثابتة ومتفق عليها، ويقع بين المرساتين بوضوح وبعيد عن منتصف الخط. ممنوع صياغة «قبل/بعد مباشرة» (D-134).",
      "playerSolve": "ثبّت الفيلمين على طرفي الخط، وتذكّر متى نزل المطلوب، وحط العلامة.",
      "modality": "text",
      "evidenceType": "none",
      "closestSliderMode": "between-anchors",
      "scalability": "HIGH",
      "mechanicFit": {
        "laqatha": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "closest": "EXCELLENT",
        "bomb": "DO_NOT_FORCE"
      },
      "answerModes": [
        "closest"
      ],
      "status": "paused",
      "pausedReason": "Owner review 2026-12-26: ترتيب سنوات، ومحد يحفظه.",
      "variants": [
        {
          "key": "between-movies",
          "name": "بين فيلمين",
          "brief": "موضع فيلم بين فيلمين أيقونيين من السكوب",
          "closestSliderMode": "between-anchors"
        }
      ],
      "capacity": 100,
      "bank": [
        {
          "key": "mt-mx-back-to-future-1985",
          "variant": "between-movies",
          "prompt": "وين يقع فيلم «Back to the Future» (الأول) بين «The Godfather» (العرّاب) و«Oppenheimer»؟",
          "brief": "صدر فيلم Back to the Future عام 1985 بين The Godfather (1972) وOppenheimer (2023).",
          "subject": [
            "Back to the Future"
          ],
          "correctValue": 1985,
          "slider": {
            "mode": "between-anchors",
            "min": 1972,
            "max": 2023,
            "step": 1,
            "leftAnchor": "The Godfather (العرّاب)",
            "rightAnchor": "Oppenheimer"
          },
          "readings": [
            {
              "source": "en.wikipedia.org",
              "quote": "The Godfather was released in March 1972."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "Oppenheimer was released in July 2023."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "Back to the Future was released in July 1985."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "mt-mx-avatar-2009",
          "variant": "between-movies",
          "prompt": "وين يقع فيلم «Avatar» (الأول) بين «The Godfather» (العرّاب) و«Oppenheimer»؟",
          "brief": "صدر فيلم Avatar عام 2009 بين The Godfather (1972) وOppenheimer (2023).",
          "subject": [
            "Avatar",
            "أفاتار"
          ],
          "correctValue": 2009,
          "slider": {
            "mode": "between-anchors",
            "min": 1972,
            "max": 2023,
            "step": 1,
            "leftAnchor": "The Godfather (العرّاب)",
            "rightAnchor": "Oppenheimer"
          },
          "readings": [
            {
              "source": "en.wikipedia.org",
              "quote": "The Godfather was released in March 1972."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "Oppenheimer was released in July 2023."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "Avatar was released in December 2009."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "mt-mx-inception-2010",
          "variant": "between-movies",
          "prompt": "وين يقع فيلم «Inception» (استهلال) بين «The Godfather» (العرّاب) و«Oppenheimer»؟",
          "brief": "صدر فيلم Inception عام 2010 بين The Godfather (1972) وOppenheimer (2023).",
          "subject": [
            "Inception"
          ],
          "correctValue": 2010,
          "slider": {
            "mode": "between-anchors",
            "min": 1972,
            "max": 2023,
            "step": 1,
            "leftAnchor": "The Godfather (العرّاب)",
            "rightAnchor": "Oppenheimer"
          },
          "readings": [
            {
              "source": "en.wikipedia.org",
              "quote": "The Godfather was released in March 1972."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "Oppenheimer was released in July 2023."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "Inception was released in July 2010."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "mt-mx-interstellar-2014",
          "variant": "between-movies",
          "prompt": "وين يقع فيلم «Interstellar» (بين النجوم) بين «The Godfather» (العرّاب) و«Oppenheimer»؟",
          "brief": "صدر فيلم Interstellar عام 2014 بين The Godfather (1972) وOppenheimer (2023).",
          "subject": [
            "Interstellar"
          ],
          "correctValue": 2014,
          "slider": {
            "mode": "between-anchors",
            "min": 1972,
            "max": 2023,
            "step": 1,
            "leftAnchor": "The Godfather (العرّاب)",
            "rightAnchor": "Oppenheimer"
          },
          "readings": [
            {
              "source": "en.wikipedia.org",
              "quote": "The Godfather was released in March 1972."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "Oppenheimer was released in July 2023."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "Interstellar was released in November 2014."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "mt-mx-parasite-2019",
          "variant": "between-movies",
          "prompt": "وين يقع الفيلم الكوري «Parasite» (طفيلي) بين «The Godfather» (العرّاب) و«Oppenheimer»؟",
          "brief": "صدر فيلم Parasite عام 2019 بين The Godfather (1972) وOppenheimer (2023).",
          "subject": [
            "Parasite",
            "طفيلي"
          ],
          "correctValue": 2019,
          "slider": {
            "mode": "between-anchors",
            "min": 1972,
            "max": 2023,
            "step": 1,
            "leftAnchor": "The Godfather (العرّاب)",
            "rightAnchor": "Oppenheimer"
          },
          "readings": [
            {
              "source": "en.wikipedia.org",
              "quote": "The Godfather was released in March 1972."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "Oppenheimer was released in July 2023."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "Parasite was released in May 2019."
            }
          ],
          "difficulty": "easy"
        }
      ]
    },
    {
      "familyKey": "voice-mimic",
      "name": "تقليد الصوت",
      "description": "جملة أو صرخة أيقونية من الأفلام العالمية الكبيرة اللي يعرفها الكل خارج السكوبات الثلاثة الثانية مدتها 3–4 ثوانٍ، ويقلّدها اللاعبون بالتسجيل ويحكم الذكاء الاصطناعي الأقرب للنبرة والكلمات (0–100%). جملة يعرفها الكل، مو حوار عادي. المقطع من مصدر مسجّل.",
      "playerSolve": "اسمع الجملة وقلّدها بنفس النبرة.",
      "modality": "audio",
      "evidenceType": "audio",
      "closestSliderMode": "voice-mimic",
      "scalability": "HIGH",
      "mechanicFit": {
        "laqatha": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "closest": "EXCELLENT",
        "bomb": "DO_NOT_FORCE"
      },
      "answerModes": [
        "closest"
      ],
      "status": "active",
      "variants": [
        {
          "key": "iconic-line",
          "name": "الجملة المشهورة",
          "brief": "جملة أو صرخة أيقونية قصيرة من فيلم",
          "closestSliderMode": "voice-mimic"
        }
      ],
      "capacity": 40
    },
    {
      "familyKey": "oscar-count",
      "name": "كم أوسكار؟",
      "description": "كم جائزة أوسكار فاز فيها فيلم مشهور، على مسطرة طرفاها فيلمين مسمّيين بعدد جوائزهم (مثل فيلم بدون أوسكار ↔ «Titanic» 11). العدد من سجل الأكاديمية الرسمي، والفيلم المطلوب يقع بين المرجعين.",
      "playerSolve": "قارن الفيلم بالمرجعين وقدّر عدد جوائزه.",
      "modality": "text",
      "evidenceType": "none",
      "closestSliderMode": "numeric-references",
      "scalability": "HIGH",
      "mechanicFit": {
        "laqatha": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "closest": "EXCELLENT",
        "bomb": "DO_NOT_FORCE"
      },
      "answerModes": [
        "closest"
      ],
      "status": "active",
      "variants": [
        {
          "key": "oscar-wins",
          "name": "عدد الجوائز",
          "brief": "عدد جوائز الأوسكار لفيلم بين مرجعين",
          "closestSliderMode": "numeric-references"
        }
      ],
      "capacity": 40
    },
    {
      "familyKey": "movie-from-image",
      "name": "وش اسم الفيلم؟",
      "description": "صورة من الفيلم والجواب اسمه (قرار المالك 2026-12-11): بوستر الفيلم إذا ما عليه اسم الفيلم ولا شعار ولا جملة تكشفه، وإلا لقطة أيقونية من الفيلم. اسم الملف ما فيه اسم الفيلم، وكل صورة لها مصدر مسجّل.",
      "playerSolve": "اعرف الفيلم من البوستر أو اللقطة.",
      "modality": "image",
      "evidenceType": "image",
      "scalability": "HIGH",
      "mechanicFit": {
        "laqatha": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE",
        "bomb": "EXCELLENT"
      },
      "answerModes": [
        "match"
      ],
      "status": "active",
      "variants": [
        {
          "key": "poster-or-still",
          "name": "بوستر أو لقطة",
          "brief": "بوستر بدون اسم الفيلم، أو لقطة أيقونية منه",
          "prompt": "وش اسم الفيلم؟"
        }
      ],
      "capacity": 120,
      "imageAcquisition": "retrieve"
    },
    {
      "familyKey": "character-face",
      "name": "مين هذي الشخصية؟",
      "description": "صورة وجه بطل أو شرير أيقوني من الأفلام العالمية الكبيرة اللي يعرفها الكل خارج السكوبات الثلاثة الثانية، والجواب اسم الشخصية. الصورة بدون أي كتابة تذكر الاسم.",
      "playerSolve": "الوجه يكفي؛ قل اسم الشخصية.",
      "modality": "image",
      "evidenceType": "image",
      "scalability": "HIGH",
      "mechanicFit": {
        "laqatha": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE",
        "bomb": "EXCELLENT"
      },
      "answerModes": [
        "match"
      ],
      "status": "active",
      "variants": [
        {
          "key": "hero",
          "name": "بطل",
          "brief": "وجه بطل أيقوني",
          "prompt": "مين هذا البطل؟"
        },
        {
          "key": "villain",
          "name": "شرير",
          "brief": "وجه شرير أيقوني",
          "prompt": "مين هذا الشرير؟"
        },
        {
          "key": "character",
          "name": "شخصية",
          "brief": "وجه شخصية معروفة",
          "prompt": "مين هذي الشخصية؟"
        }
      ],
      "capacity": 120,
      "imageAcquisition": "retrieve"
    },
    {
      "familyKey": "iconic-prop",
      "name": "وش اسم هالغرض؟",
      "description": "صورة سلاح أو مركبة أو أداة أيقونية من الأفلام العالمية الكبيرة اللي يعرفها الكل خارج السكوبات الثلاثة الثانية: سلاح أو مركبة أو غرض أيقوني (السيف الضوئي، الديلوريان، علبة الشوكولاتة في فورست غامب، قلادة تايتانك). الجواب اسم الغرض، والصورة بدون كتابة تكشفه.",
      "playerSolve": "اعرف الغرض من شكله.",
      "modality": "image",
      "evidenceType": "image",
      "scalability": "HIGH",
      "mechanicFit": {
        "laqatha": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE",
        "bomb": "EXCELLENT"
      },
      "answerModes": [
        "match"
      ],
      "status": "active",
      "variants": [
        {
          "key": "weapon",
          "name": "سلاح",
          "brief": "سلاح أيقوني",
          "prompt": "وش اسم هالسلاح؟"
        },
        {
          "key": "vehicle",
          "name": "مركبة",
          "brief": "مركبة أو سيارة أيقونية",
          "prompt": "وش اسم هالمركبة؟"
        },
        {
          "key": "artifact",
          "name": "أداة",
          "brief": "أداة أو قطعة أثرية أيقونية",
          "prompt": "وش اسم هالأداة؟"
        }
      ],
      "capacity": 80,
      "imageAcquisition": "retrieve"
    },
    {
      "familyKey": "quote-missing-word",
      "name": "الكلمة الناقصة",
      "description": "بطاقة نصية يرسمها المحرك (D-140): جملة مشهورة من فيلم وكلمة وحدة منها مخفية، واللاعب يكتبها. جمل الأفلام الأصلية بالإنجليزي كما يعرفها الجمهور. السؤال «وش الكلمة الناقصة؟» والجملة في `cardText` والكلمة المخفية مكتوبة ____ مرة وحدة. الحد (D-141): 6 كلمات أو أقل مع الفراغ. الكلمة المخفية ما لها بديل يركب على المعنى، وما تكون من اسم الفيلم.",
      "playerSolve": "اسمع الجملة في راسك، والكلمة تطلع لحالها.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "HIGH",
      "mechanicFit": {
        "laqatha": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE",
        "bomb": "EXCELLENT"
      },
      "answerModes": [
        "match"
      ],
      "status": "active",
      "variants": [
        {
          "key": "missing-word",
          "name": "الكلمة الناقصة",
          "brief": "جملة فيلم مشهورة وكلمة وحدة مخفية",
          "prompt": "وش الكلمة الناقصة؟"
        }
      ],
      "capacity": 80,
      "bank": [
        {
          "key": "bq-mx-300-sparta",
          "variant": "missing-word",
          "cardText": "This is ____",
          "brief": "«300» (ليونيداس). نص البطاقة (cardText) حرفيًا: «This is ____». والجواب «Sparta». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "300",
            "سبارتا"
          ],
          "readings": [
            {
              "source": "imdb.com",
              "quote": "King Leonidas: This is Sparta! — 300 (2006)."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "This is Sparta! is the famous shout from 300."
            }
          ],
          "accepted": [
            "Sparta",
            "سبارتا",
            "اسبارطة"
          ],
          "difficulty": "easy"
        },
        {
          "key": "bq-mx-terminator-back",
          "variant": "missing-word",
          "cardText": "I'll be ____",
          "brief": "«The Terminator» (أرنولد). نص البطاقة (cardText) حرفيًا: «I'll be ____». والجواب «back». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "The Terminator",
            "تيرمينيتور"
          ],
          "readings": [
            {
              "source": "imdb.com",
              "quote": "Terminator: I'll be back — The Terminator (1984)."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "I'll be back — Arnold Schwarzenegger's iconic catchphrase."
            }
          ],
          "accepted": [
            "back",
            "باك"
          ],
          "difficulty": "easy"
        },
        {
          "key": "bq-mx-godfather-refuse",
          "variant": "missing-word",
          "cardText": "an offer he can't ____",
          "brief": "«The Godfather» (العرّاب). نص البطاقة (cardText) حرفيًا: «an offer he can't ____». والجواب «refuse». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "The Godfather",
            "العرّاب"
          ],
          "readings": [
            {
              "source": "imdb.com",
              "quote": "Don Corleone: I'm gonna make him an offer he can't refuse."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "An offer he can't refuse — The Godfather (1972)."
            }
          ],
          "accepted": [
            "refuse",
            "يرفضه"
          ],
          "difficulty": "easy"
        },
        {
          "key": "bq-mx-starwars-father",
          "variant": "missing-word",
          "cardText": "I am your ____",
          "brief": "«Star Wars» (دارث فيدر). نص البطاقة (cardText) حرفيًا: «I am your ____». والجواب «father». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "Star Wars",
            "دارث فيدر"
          ],
          "readings": [
            {
              "source": "imdb.com",
              "quote": "Darth Vader: No, I am your father — The Empire Strikes Back."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "I am your father — Darth Vader in Star Wars."
            }
          ],
          "accepted": [
            "father",
            "أبوك",
            "والدك"
          ],
          "difficulty": "easy"
        },
        {
          "key": "bq-mx-scarface-friend",
          "variant": "missing-word",
          "cardText": "Say hello to my little ____",
          "brief": "«Scarface» (توني مونتانا). نص البطاقة (cardText) حرفيًا: «Say hello to my little ____». والجواب «friend». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "Scarface",
            "سكارفيس"
          ],
          "readings": [
            {
              "source": "imdb.com",
              "quote": "Tony Montana: Say hello to my little friend! — Scarface (1983)."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "Say hello to my little friend — iconic line from Scarface."
            }
          ],
          "accepted": [
            "friend",
            "صديقي"
          ],
          "difficulty": "easy"
        }
      ]
    },
    {
      "familyKey": "quote-to-movie",
      "name": "من أي فيلم؟",
      "description": "بطاقة نصية يرسمها المحرك (D-140): 4 كلمات أو أقل من جملة مشهورة، واللاعب يكتب اسم الفيلم. جمل الأفلام الأصلية بالإنجليزي كما يعرفها الجمهور. السؤال «من أي فيلم هالمقولة؟» والجملة في `cardText`، والجملة ما فيها اسم الفيلم ولا اسم شخصية يكشفه (D-141).",
      "playerSolve": "اعرف الفيلم من جملته.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "HIGH",
      "mechanicFit": {
        "laqatha": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE",
        "bomb": "EXCELLENT"
      },
      "answerModes": [
        "match"
      ],
      "status": "active",
      "variants": [
        {
          "key": "name-the-movie",
          "name": "اسم الفيلم",
          "brief": "جملة مشهورة والجواب اسم فيلمها",
          "prompt": "من أي فيلم هالمقولة؟"
        }
      ],
      "capacity": 80,
      "bank": [
        {
          "key": "bq-mx-titanic-king",
          "variant": "name-the-movie",
          "cardText": "king of the world!",
          "brief": "«Titanic». نص البطاقة (cardText) حرفيًا: «king of the world!». والجواب «Titanic». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "Titanic",
            "تايتانيك"
          ],
          "readings": [
            {
              "source": "imdb.com",
              "quote": "Jack: I'm the king of the world! — Titanic (1997)."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "I'm the king of the world! — Leonardo DiCaprio in Titanic."
            }
          ],
          "accepted": [
            "Titanic",
            "تايتانيك",
            "تيتانيك"
          ],
          "difficulty": "easy"
        },
        {
          "key": "bq-mx-gladiator-entertained",
          "variant": "name-the-movie",
          "cardText": "Are you not entertained?",
          "brief": "«Gladiator». نص البطاقة (cardText) حرفيًا: «Are you not entertained?». والجواب «Gladiator». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "Gladiator",
            "غلادييتر"
          ],
          "readings": [
            {
              "source": "imdb.com",
              "quote": "Maximus: Are you not entertained? — Gladiator (2000)."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "Are you not entertained? — Russell Crowe in Gladiator."
            }
          ],
          "accepted": [
            "Gladiator",
            "غلادييتر",
            "المصارع"
          ],
          "difficulty": "easy"
        },
        {
          "key": "bq-mx-forrest-chocolates",
          "variant": "name-the-movie",
          "cardText": "box of chocolates",
          "brief": "«Forrest Gump». نص البطاقة (cardText) حرفيًا: «box of chocolates». والجواب «Forrest Gump». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "Forrest Gump",
            "فورست غامب"
          ],
          "readings": [
            {
              "source": "imdb.com",
              "quote": "Life was like a box of chocolates — Forrest Gump (1994)."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "Box of chocolates — iconic quote from Forrest Gump."
            }
          ],
          "accepted": [
            "Forrest Gump",
            "فورست غامب",
            "فورست جامب"
          ],
          "difficulty": "easy"
        },
        {
          "key": "bq-mx-taken-find-you",
          "variant": "name-the-movie",
          "cardText": "I will find you",
          "brief": "«Taken». نص البطاقة (cardText) حرفيًا: «I will find you». والجواب «Taken». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "Taken",
            "تيكن"
          ],
          "readings": [
            {
              "source": "imdb.com",
              "quote": "Bryan Mills: I will look for you, I will find you, and I will kill you — Taken (2008)."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "I will find you — Liam Neeson's famous phone speech in Taken."
            }
          ],
          "accepted": [
            "Taken",
            "تيكن"
          ],
          "difficulty": "easy"
        },
        {
          "key": "bq-mx-fast-family",
          "variant": "name-the-movie",
          "cardText": "I got family",
          "brief": "«Fast & Furious». نص البطاقة (cardText) حرفيًا: «I got family». والجواب «Fast & Furious». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "Fast & Furious",
            "فاست اند فيوريوس"
          ],
          "readings": [
            {
              "source": "imdb.com",
              "quote": "Dom Toretto: I don't have friends. I got family — Furious 7."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "I got family — Dominic Toretto's signature line in Fast & Furious."
            }
          ],
          "accepted": [
            "Fast & Furious",
            "Fast and Furious",
            "فاست اند فيوريوس",
            "السرعة والغضب"
          ],
          "difficulty": "easy"
        }
      ]
    },
    {
      "familyKey": "mix-why",
      "name": "ليش سواها؟",
      "description": "سؤال من أفلام عالمية مشهورة عن سبب تصرف شخصية في مشهد يتذكره اللي شاف الفيلم، أو الحيلة اللي طلع فيها من الموقف. الخيارات الغلط أسباب يغري فيها نفس المشهد، وما ينكشف فيها حرق. السؤال وجوابه من bank بالحرف (content-sources/movies/movies-mix/mix-why.json)، وممنوع أي حقيقة برا البنك.",
      "playerSolve": "يتذكر المشهد ويختار السبب أو الحيلة الصح بين أربع خيارات كلها تناسب الموقف.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "LOW",
      "mechanicFit": {
        "laqatha": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "status": "active",
      "variants": [
        {
          "key": "motive",
          "name": "ليش سواها؟",
          "brief": "Why a character did a remembered thing in a well-known film; the real reason against reasons the same scene makes tempting؛ السؤال من bank بالحرف.",
          "evidenceType": "none",
          "capacity": 11
        },
        {
          "key": "plan",
          "name": "كيف سواها؟",
          "brief": "The trick a character used to get out, get in or get something; the real trick against other tricks that would fit the scene؛ السؤال من bank بالحرف.",
          "evidenceType": "none",
          "capacity": 16
        }
      ],
      "bank": [
        {
          "key": "mix-home-overslept",
          "variant": "motive",
          "difficulty": "easy",
          "brief": "The night before the trip the power fails, so the alarm clock resets and the McCallisters oversleep. (sources in content-sources/movies/movies-mix/mix-why.json). Text question, no picture.",
          "subject": [
            "Home Alone"
          ],
          "readings": [
            {
              "source": "Fandom",
              "url": "https://homealone.fandom.com/wiki/Home_Alone",
              "quote": "land on an electricity wire, resulting in a power failure. The next morning, when Kate taps the alarm clock, which is flashing 12:00, she picks up her watch to check the time, realizing that they've slept in"
            },
            {
              "source": "filmsite.org",
              "url": "https://www.filmsite.org/homealone.html",
              "quote": "there was a confused and frantic rush to leave due to an overnight power outage, high winds, downed phone lines, and a late wake-up alarm on a clock radio (causing them to sleep-in)"
            }
          ],
          "prompt": "في «Home Alone»، ليش العايلة قامت متأخرة يوم السفر؟",
          "options": [
            "انقطعت الكهرباء بالليل",
            "ضبطوا المنبه على وقت غلط",
            "كيفن طفّى المنبه",
            "سهروا يجهزون الشنط"
          ],
          "reasons": [
            "البيت كله فوضى والغلط وارد",
            "كيفن كان زعلان منهم",
            "عندهم سفر وشنط كثيرة"
          ]
        },
        {
          "key": "mix-avatar-seeds",
          "variant": "motive",
          "difficulty": "medium",
          "brief": "Sacred seeds settle on Jake and Neytiri takes it as a sign, so she brings him to her clan. (sources in content-sources/movies/movies-mix/mix-why.json). Text question, no picture.",
          "subject": [
            "Avatar",
            "أفاتار"
          ],
          "readings": [
            {
              "source": "Fandom",
              "url": "https://james-camerons-avatar.fandom.com/wiki/Avatar_(film)",
              "quote": "jellyfish-like creatures known as woodsprites briefly float on Jake, amazing Neytiri who explains that they are the seeds of Eywa, a spiritual and also physical biological entity that the Na'vi revere. Neytiri takes it as a sign"
            },
            {
              "source": "Wikiquote",
              "url": "https://en.wikiquote.org/wiki/Avatar_(2009_film)",
              "quote": "[As sacred seeds gather around him, and land on him] What are they? Neytiri: Seeds of the sacred tree – very pure spirits."
            }
          ],
          "prompt": "في «Avatar»، وش اللي خلّى نيتيري تاخذ جيك لقبيلتها بدل ما تتركه بالغابة؟",
          "options": [
            "بذور الشجرة المقدسة نزلت عليه",
            "عرفت إنه يتكلم لغة قبيلتها",
            "أبوها طالب أسير من البشر",
            "أنقذها من وحوش الغابة بالليل"
          ],
          "reasons": [
            "فريقه يدرس لغة القبيلة",
            "القبيلة تبي تفهم البشر",
            "الغابة مليانة وحوش تلك الليلة"
          ]
        },
        {
          "key": "mix-300-ephialtes",
          "variant": "motive",
          "difficulty": "medium",
          "brief": "Leonidas turns Ephialtes down because he cannot raise his shield high enough to hold the phalanx. (sources in content-sources/movies/movies-mix/mix-why.json). Text question, no picture.",
          "subject": [
            "300"
          ],
          "readings": [
            {
              "source": "Fandom",
              "url": "https://300.fandom.com/wiki/Ephialtes",
              "quote": "he volunteered to Leonidas to join the army, but Ephialtes was too weak to raise his shield high enough so Leonidas rejected him."
            },
            {
              "source": "spoilertown.com",
              "url": "https://spoilertown.com/300-2006",
              "quote": "Ephialtes cannot raise his shield high enough to maintain the integrity of the phalanx wall, and one gap kills everyone."
            }
          ],
          "prompt": "في «300»، ليش ليونايدس رفض يضم الأحدب إفيالتس لجيشه؟",
          "options": [
            "ما يقدر يرفع درعه",
            "أكبر من العمر المسموح",
            "أبوه هرب من سبارتا",
            "ما تدرب مع الجيش"
          ],
          "reasons": [
            "ليونايدس اختار رجاله بشروط",
            "أهله فعلاً هربوا من سبارتا",
            "الإسبرطي يتدرب من صغره"
          ]
        },
        {
          "key": "mix-mib-girl",
          "variant": "motive",
          "difficulty": "medium",
          "brief": "In the shooting test Edwards fires at the cut-out of a little girl because she carries advanced quantum physics books. (sources in content-sources/movies/movies-mix/mix-why.json). Text question, no picture.",
          "subject": [
            "Men in Black"
          ],
          "readings": [
            {
              "source": "Fandom",
              "url": "https://meninblack.fandom.com/wiki/Men_in_Black_(film)",
              "quote": "the target Edwards shot was an eight-year old girl reading quantum physics books."
            },
            {
              "source": "imsdb.com",
              "url": "https://imsdb.com/scripts/Men-in-Black.html",
              "quote": "the girl's books were way too advanced for an eight-year-old's."
            }
          ],
          "prompt": "في «Men in Black»، ليش ويل سميث أطلق على مجسّم البنت الصغيرة وترك الوحوش؟",
          "options": [
            "كتبها أكبر من عمرها",
            "عيونها ما كانت ترمش",
            "كانت تخبي سلاح وراها",
            "ظلها كان ظل وحش"
          ],
          "reasons": [
            "علامة معروفة للمخلوقات المتخفية",
            "هذا المتوقع باختبار رماية",
            "الفيلم كله عن وحوش متنكرة"
          ]
        },
        {
          "key": "mix-truman-father",
          "variant": "motive",
          "difficulty": "medium",
          "brief": "The show staged the drowning of Truman's father so that Truman would fear the water and never leave. (sources in content-sources/movies/movies-mix/mix-why.json). Text question, no picture.",
          "subject": [
            "The Truman Show"
          ],
          "readings": [
            {
              "source": "Fandom",
              "url": "https://hero.fandom.com/wiki/Truman_Burbank",
              "quote": "Christof engineered the \"death\" of Truman's father, Kirk in the sea in order to give Truman aquaphobia."
            },
            {
              "source": "spoilertown.com",
              "url": "https://spoilertown.com/the-truman-show-1998",
              "quote": "A manufactured fear of water, implanted after the staged drowning death of his “father” in childhood, keeps him from sailing away."
            }
          ],
          "prompt": "في «The Truman Show»، ليش المخرج رتّب مشهد غرق أبو ترومان بالبحر؟",
          "options": [
            "عشان ترومان يخاف من البحر",
            "عشان ترتفع نسبة المشاهدة",
            "عشان الممثل طلب يترك الدور",
            "عشان ترومان يتعلق بأمه"
          ],
          "reasons": [
            "البرنامج عايش على المشاهدين",
            "الأب فعلاً اختفى من البرنامج",
            "الأم جزء من الخطة بعد"
          ]
        },
        {
          "key": "mix-sw-r2",
          "variant": "motive",
          "difficulty": "medium",
          "brief": "Owen first picks a red droid, but it blows its motivator, so he takes R2-D2 instead. (sources in content-sources/movies/movies-mix/mix-why.json). Text question, no picture.",
          "subject": [
            "Star Wars"
          ],
          "readings": [
            {
              "source": "filmsite.org",
              "url": "https://www.filmsite.org/starw.html",
              "quote": "Uncle Owen chooses a different, smaller red droid along with C-3PO. To R2's delight, the droid short-circuits as it is led away, a faulty unit with a \"bad motivator.\""
            },
            {
              "source": "imsdb.com",
              "url": "https://imsdb.com/scripts/Star-Wars-A-New-Hope.html",
              "quote": "a plate pops off the head of the red astro-droid's head plate and it sparks wildly. LUKE Uncle Owen... OWEN Yeah? LUKE This R2 unit has a bad motivator."
            }
          ],
          "prompt": "في أول «Star Wars»، عم لوك اختار روبوت أحمر. وش خلّاه يغيّره وياخذ R2-D2؟",
          "options": [
            "الأحمر خرب وهم ماشين",
            "سعر الأحمر طلع أغلى",
            "لوك شاف الرسالة السرية",
            "البايع رفض يبيع الأحمر"
          ],
          "reasons": [
            "كانوا يفاصلون على السعر",
            "الرسالة فعلاً داخل الأزرق",
            "البياعين شكلهم ما ينوثق فيهم"
          ]
        },
        {
          "key": "mix-maverick-rooster",
          "variant": "motive",
          "difficulty": "medium",
          "brief": "Rooster resents Maverick for blocking his application to the Naval Academy. (sources in content-sources/movies/movies-mix/mix-why.json). Text question, no picture.",
          "subject": [
            "Top Gun: Maverick"
          ],
          "readings": [
            {
              "source": "Wikiquote",
              "url": "https://en.wikiquote.org/wiki/Top_Gun:_Maverick",
              "quote": "Why'd you pull my papers at the Academy? Why did you stand in my way?"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Top_Gun:_Maverick",
              "quote": "Rooster, unaware of this, resents Maverick for blocking his Naval Academy application"
            }
          ],
          "prompt": "في «Top Gun: Maverick»، وش اللي سواه مافريك وخلّى روستر شايل عليه من سنين؟",
          "options": [
            "وقف أوراق قبوله بالأكاديمية",
            "طرده من أول تدريب معه",
            "ما حضر عزاء أبوه",
            "أعطى مكانه بالمهمة لطيار ثاني"
          ],
          "reasons": [
            "مافريك مدربه وممكن يطرده",
            "أبوه صديق مافريك القديم",
            "المنافسة بين الطيارين قوية"
          ]
        },
        {
          "key": "mix-museum-rexy",
          "variant": "motive",
          "difficulty": "easy",
          "brief": "The T. rex skeleton chases Larry because it wants him to throw a bone, like a dog. (sources in content-sources/movies/movies-mix/mix-why.json). Text question, no picture.",
          "subject": [
            "Night at the Museum"
          ],
          "readings": [
            {
              "source": "Fandom",
              "url": "https://natm.fandom.com/wiki/Rexy",
              "quote": "Rexy chases Larry around the museum in an attempt to get him throw him a bone (one of his ribs)."
            },
            {
              "source": "moriareviews.com",
              "url": "https://www.moriareviews.com/fantasy/night-at-the-museum-2006.htm",
              "quote": "a very well animated dinosaur skeleton chasing one of its own bones around the halls like a dog"
            }
          ],
          "prompt": "في «Night at the Museum»، ليش هيكل الديناصور كان يلاحق الحارس لاري؟",
          "options": [
            "يبيه يرمي له العظمة",
            "يبي يطلع من باب المتحف",
            "يحسبه سرق بيضته",
            "يدور اللوح الذهبي"
          ],
          "reasons": [
            "كل المعروضات تبي تطلع",
            "الديناصورات تحمي بيضها",
            "اللوح هو سر المتحف"
          ]
        },
        {
          "key": "mix-dune-spit",
          "variant": "motive",
          "difficulty": "medium",
          "brief": "Stilgar spits in front of Duke Leto: giving up body water is a Fremen sign of respect. (sources in content-sources/movies/movies-mix/mix-why.json). Text question, no picture.",
          "subject": [
            "Dune"
          ],
          "readings": [
            {
              "source": "Fandom",
              "url": "https://dune.fandom.com/wiki/Dune_(2021_film)",
              "quote": "When Stilgar spits toward the Duke, tension in the room runs high until Duncan again explains that it is a gesture of high respect"
            },
            {
              "source": "spoilertown.com",
              "url": "https://spoilertown.com/dune-2021",
              "quote": "The Fremen leader Stilgar visits the palace, spits on the table as a gift of water"
            }
          ],
          "prompt": "في «Dune»، وش كان يقصد زعيم الصحراء ستيلجار يوم تفل قدام الدوق؟",
          "options": [
            "يحترمه ويهديه من مويته",
            "يتحداه لقتال بالسكاكين",
            "يرفض وجوده بأرضه",
            "يحذره من موية مسمومة"
          ],
          "reasons": [
            "الفريمن مشهورين بالسكاكين",
            "الدوق غريب على أرضهم",
            "القصر مليان محاولات اغتيال"
          ]
        },
        {
          "key": "mix-martian-left",
          "variant": "motive",
          "difficulty": "medium",
          "brief": "Debris broke Watney's suit monitor, so the crew got no life signs and left believing he was dead. (sources in content-sources/movies/movies-mix/mix-why.json). Text question, no picture.",
          "subject": [
            "The Martian"
          ],
          "readings": [
            {
              "source": "Fandom",
              "url": "https://hero.fandom.com/wiki/Mark_Watney",
              "quote": "He removes a piece of antenna from his stomach and suit's biomonitor, which caused the erroneous life-sign readings"
            },
            {
              "source": "spoilertown.com",
              "url": "https://spoilertown.com/the-martian-2015",
              "quote": "a flying antenna strikes Watney and hurls him into the dark. His suit’s biomonitor goes offline. Lewis searches as long as she can, but with the MAV about to topple, she makes the agonizing call to launch."
            }
          ],
          "prompt": "في «The Martian»، وش خلّى الطاقم يقلع ويترك مارك على المريخ؟",
          "options": [
            "جهاز بدلته وقف يعطي نبضه",
            "طلب منهم يقلعون بدونه",
            "الصاروخ ما يكفي الكل",
            "ناسا أمرتهم يتركونه ويرجعون"
          ],
          "reasons": [
            "ممكن يضحي عشان الفريق",
            "الصاروخ كان بيطيح من العاصفة",
            "ناسا هي اللي تقرر عادة"
          ]
        },
        {
          "key": "mix-opp-kyoto",
          "variant": "motive",
          "difficulty": "hard",
          "brief": "Choosing targets, Secretary of War Stimson removes Kyoto and adds that he and his wife honeymooned there. (sources in content-sources/movies/movies-mix/mix-why.json). Text question, no picture.",
          "subject": [
            "Oppenheimer"
          ],
          "readings": [
            {
              "source": "Wikiquote",
              "url": "https://en.wikiquote.org/wiki/Oppenheimer_(film)",
              "quote": "I've taken Kyoto off the list due to its cultural significance to the Japanese people. Also, [chuckles] my wife and I honeymooned there."
            },
            {
              "source": "slashfilm.com",
              "url": "https://www.slashfilm.com/1351827/oppenheimer-stomach-turning-moment-added-by-actor",
              "quote": "Henry Stimson, suggests the US not bomb Kyoto because he and his wife honeymooned there."
            }
          ],
          "prompt": "في «Oppenheimer»، وزير الحرب شال مدينة كيوتو من القائمة. وش السبب الشخصي اللي قاله؟",
          "options": [
            "قضى فيها شهر العسل",
            "ولده يدرس فيها",
            "اشتغل سفير فيها سنتين",
            "زوجته مولودة فيها"
          ],
          "reasons": [
            "سبب شخصي يخلي الأب يتردد",
            "كثير وزراء كانوا سفراء",
            "الزوجة فعلاً لها علاقة"
          ]
        },
        {
          "key": "mix-castaway-tooth",
          "variant": "plan",
          "difficulty": "easy",
          "brief": "Alone on the island, Chuck knocks out his bad tooth with an ice skate blade and a rock. (sources in content-sources/movies/movies-mix/mix-why.json). Text question, no picture.",
          "subject": [
            "Cast Away"
          ],
          "readings": [
            {
              "source": "slashfilm.com",
              "url": "https://www.slashfilm.com/651074/cast-away-ending-explained-time-stops-for-no-one",
              "quote": "At one point he extracts an infected tooth with a rock and an ice skating blade as a means of survival."
            },
            {
              "source": "spoilertown.com",
              "url": "https://spoilertown.com/cast-away-2000",
              "quote": "Chuck presses the blade of an ice skate against the tooth and strikes it with a rock."
            }
          ],
          "prompt": "في «Cast Away»، بوش خلع تشاك ضرسه اللي يوجعه؟",
          "options": [
            "شفرة حذاء تزلج وحجر",
            "خيط مربوط بصخرة طايحة",
            "صدفة حادة وعصا خشب",
            "سلك شريط فيديو وغصن"
          ],
          "reasons": [
            "طريقة الخيط معروفة بالأفلام",
            "الصدف متوفر بالجزيرة",
            "الأشرطة وصلته بالطرود"
          ]
        },
        {
          "key": "mix-castaway-sail",
          "variant": "plan",
          "difficulty": "medium",
          "brief": "A piece of a plastic portable toilet washes up and Chuck uses it as the sail of his raft. (sources in content-sources/movies/movies-mix/mix-why.json). Text question, no picture.",
          "subject": [
            "Cast Away"
          ],
          "readings": [
            {
              "source": "Fandom",
              "url": "https://20thcenturystudios.fandom.com/wiki/Cast_Away",
              "quote": "After a large section from a portable toilet enclosure washes up on the island, he builds a raft, using the plastic as a sail."
            },
            {
              "source": "spoilertown.com",
              "url": "https://spoilertown.com/cast-away-2000",
              "quote": "half of a plastic portable toilet. Chuck recognizes it as a sail."
            }
          ],
          "prompt": "في «Cast Away»، من وين جاب تشاك الشراع يوم بنى الطوف؟",
          "options": [
            "قطعة من حمام متنقل",
            "باب الطيارة الطايحة",
            "مظلة نجاة من الطيارة",
            "أكياس الطرود المخيطة"
          ],
          "reasons": [
            "الطيارة طاحت جنبه",
            "المظلات موجودة بالطيارات",
            "الطرود أنقذته بكل شي"
          ]
        },
        {
          "key": "mix-catchme-hotel",
          "variant": "plan",
          "difficulty": "easy",
          "brief": "Cornered in a hotel room, Frank tells Hanratty that he is a Secret Service agent and walks out. (sources in content-sources/movies/movies-mix/mix-why.json). Text question, no picture.",
          "subject": [
            "Catch Me If You Can"
          ],
          "readings": [
            {
              "source": "Fandom",
              "url": "https://movies.fandom.com/wiki/Catch_Me_If_You_Can",
              "quote": "Carl finds him at a hotel, but Frank tricks Carl into believing he is a Secret Service agent named Barry Allen."
            },
            {
              "source": "spoilertown.com",
              "url": "https://spoilertown.com/catch-me-if-you-can-2002",
              "quote": "Their first confrontation happens in a Florida hotel room, and Frank talks his way out of it by pretending to be a Secret Service agent."
            }
          ],
          "prompt": "في «Catch Me If You Can»، المحقق هانراتي دخل على فرانك بالفندق. كيف فرانك طلع منها؟",
          "options": [
            "قال إنه عميل حكومي مثله",
            "قال إنه موظف صيانة بالفندق",
            "نط من شباك الغرفة",
            "طلع بلبس طيار"
          ],
          "reasons": [
            "سهل يتنكر بأي وظيفة",
            "يهرب من الشباك بمشهد ثاني",
            "بدلة الطيار أشهر تنكر له"
          ]
        },
        {
          "key": "mix-et-thermometer",
          "variant": "plan",
          "difficulty": "medium",
          "brief": "Elliott fakes a fever by heating the thermometer under a lamp so that he can stay home with E.T. (sources in content-sources/movies/movies-mix/mix-why.json). Text question, no picture.",
          "subject": [
            "إي تي",
            "E.T. the Extra-Terrestrial"
          ],
          "readings": [
            {
              "source": "filmsite.org",
              "url": "https://www.filmsite.org/etth.html",
              "quote": "Elliott feigns illness (with the old boyhood tricks of heating up the thermometer under a lamp and putting a blue heating pad over his face) to remain home from school"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/E.T._the_Extra-Terrestrial",
              "quote": "Elliott fakes illness by holding a thermometer to the bulb in his lamp while covering his face with a heating pad"
            }
          ],
          "prompt": "في «E.T.‎»، كيف إليوت أقنع أمه إنه مريض عشان يغيب عن المدرسة؟",
          "options": [
            "سخّن ميزان الحرارة باللمبة",
            "حط ميزان الحرارة بكوب شاي",
            "رسم حبوب حمرا على وجهه",
            "شرب موية مالحة"
          ],
          "reasons": [
            "حيلة مشهورة بعد",
            "حيلة تنفع مع الأمهات",
            "يطلع شكله تعبان فعلاً"
          ]
        },
        {
          "key": "mix-et-halloween",
          "variant": "plan",
          "difficulty": "easy",
          "brief": "On Halloween the boys put a sheet over E.T. and pass him off as their sister Gertie dressed as a ghost. (sources in content-sources/movies/movies-mix/mix-why.json). Text question, no picture.",
          "subject": [
            "إي تي",
            "E.T. the Extra-Terrestrial"
          ],
          "readings": [
            {
              "source": "Fandom",
              "url": "https://universalstudios.fandom.com/wiki/E.T._the_Extra-Terrestrial",
              "quote": "On Halloween, Elliot and Michael dress E.T. up in a sheet, pretending to their Mother that it is Gertie dressed up as a ghost."
            },
            {
              "source": "filmsite.org",
              "url": "https://www.filmsite.org/etth2.html",
              "quote": "E.T. is draped with a white sheet and wears oversized clown shoes over his three-toed feet, pretending to be Gertie dressed as a goblin."
            }
          ],
          "prompt": "في «E.T.‎»، كيف الأخوان طلّعوا إي تي من البيت قدام أمهم؟",
          "options": [
            "غطوه بشرشف كأنه أختهم",
            "خبوه بسلة الدراجة",
            "حطوه بعربة الحلوى",
            "لبسوه بدلة رائد فضاء"
          ],
          "reasons": [
            "مشهد السلة هو أشهر مشهد",
            "كانت ليلة الهالوين والحلوى",
            "الليلة كلها أزياء تنكرية"
          ]
        },
        {
          "key": "mix-parasite-housekeeper",
          "variant": "plan",
          "difficulty": "medium",
          "brief": "The Kims use the housekeeper's peach allergy to make her look like she has tuberculosis. (sources in content-sources/movies/movies-mix/mix-why.json). Text question, no picture.",
          "subject": [
            "Parasite"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Parasite_(2019_film)",
              "quote": "The Kims exploit the peach allergy of the Parks' longtime housekeeper, Moon-gwang, to convince Mrs Park that Moon-gwang has tuberculosis"
            },
            {
              "source": "thisisbarry.com",
              "url": "https://www.thisisbarry.com/film/parasite-ending-explained-2019-korean-film-gisaengchung/",
              "quote": "They identify her allergy to peaches and use that to seem like she has tuberculosis."
            }
          ],
          "prompt": "في «Parasite»، كيف عائلة كيم خلّت الأم تطرد مدبرة المنزل؟",
          "options": [
            "استغلوا حساسيتها من الخوخ",
            "خبوا ساعة مسروقة داخل شنطتها",
            "كسروا تحفة واتهموها",
            "زوروا رسالة بخطها"
          ],
          "reasons": [
            "تهمة السرقة أسهل خطة",
            "البيت مليان تحف غالية",
            "البنت أصلاً شاطرة بالتزوير"
          ]
        },
        {
          "key": "mix-t2-wolfie",
          "variant": "plan",
          "difficulty": "medium",
          "brief": "On the phone the Terminator asks about the dog using a wrong name, and the fake mother does not notice. (sources in content-sources/movies/movies-mix/mix-why.json). Text question, no picture.",
          "subject": [
            "Terminator 2",
            "Terminator 2: Judgment Day"
          ],
          "readings": [
            {
              "source": "Fandom",
              "url": "https://terminator.fandom.com/wiki/Max",
              "quote": "After learning the dog's real name Max from John, he asked \"Janelle\" why Wolfie was barking. \"Janelle\" failed to recognize that the name was incorrect, assuring that \"Wolfie\" was just fine."
            },
            {
              "source": "whatculture.com",
              "url": "https://whatculture.com/amp/film/10-smartest-decisions-in-sci-fi-movie-history?page=5",
              "quote": "mimicking John's voice as he asks his mother what's wrong with \"Wolfie\". John's mother, having been assimilated by the T-1000 (Robert Patrick), doesn't know the dog's real name is Max"
            }
          ],
          "prompt": "في «Terminator 2»، كيف المدمّر كشف على التلفون إن أم جون البديلة مزيفة؟",
          "options": [
            "سأل عن الكلب باسم غلط",
            "سألها عن عيد ميلاد جون",
            "طلب منها كلمة السر",
            "سمع صوت معدن بالخلفية"
          ],
          "reasons": [
            "سؤال شخصي ما يعرفه غريب",
            "كلمات السر عادة العملاء",
            "العدو مصنوع من معدن سائل"
          ]
        },
        {
          "key": "mix-bttf-vader",
          "variant": "plan",
          "difficulty": "easy",
          "brief": "Marty puts on his radiation suit and scares the sleeping George by claiming to be Darth Vader from planet Vulcan. (sources in content-sources/movies/movies-mix/mix-why.json). Text question, no picture.",
          "subject": [
            "Back to the Future"
          ],
          "readings": [
            {
              "source": "Fandom",
              "url": "https://backtothefuture.fandom.com/wiki/Back_to_the_Future",
              "quote": "Marty dresses up in his radioactive suit and rudely awakes George while sleeping. Marty claims to be \"Darth Vader\" from the planet \"Vulcan.\" The next morning, George finds Marty because he is now convinced that he must woo Lorraine."
            },
            {
              "source": "geeksofdoom.com",
              "url": "https://geeksofdoom.com/2010/10/25/revisiting-a-classic-13-moments-from-back-to-the-future-that-still-get-a-reaction",
              "quote": "“I am Darth Vader from the planet Vulcan,” Marty exclaims while holding up a gloved hand in the Vulcan salute."
            }
          ],
          "prompt": "في «Back to the Future»، كيف مارتي أجبر أبوه الشاب جورج يعزم لورين للحفلة؟",
          "options": [
            "زاره بالليل كأنه كائن فضائي",
            "زوّر رسالة حب باسم لورين الشابة",
            "قال له إنه ولده",
            "هدده يقول لبيف"
          ],
          "reasons": [
            "رسايل الحب حيلة معروفة",
            "هي الحقيقة فعلاً",
            "بيف مخوّف جورج طول الفيلم"
          ]
        },
        {
          "key": "mix-jp-can",
          "variant": "plan",
          "difficulty": "easy",
          "brief": "Nedry is given a fake shaving cream can to smuggle the dinosaur embryos out. (sources in content-sources/movies/movies-mix/mix-why.json). Text question, no picture.",
          "subject": [
            "Jurassic Park"
          ],
          "readings": [
            {
              "source": "filmsite.org",
              "url": "https://www.filmsite.org/jurassicpark.html",
              "quote": "Nedry was instructed to hide the valuable frozen, fertilized and viable dinosaur embryos in a disguised shaving cream can of Barbasol to avoid detection by customs"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Jurassic_Park_(film)",
              "quote": "In the film, Dodgson gives Nedry a container, disguised as a can of shaving cream, which is used to transport the stolen dinosaur embryos."
            }
          ],
          "prompt": "في «Jurassic Park»، وين نيدري خبّى أجنة الديناصورات عشان يهربها؟",
          "options": [
            "علبة رغوة حلاقة",
            "ترمس قهوة معدني",
            "علبة مشروب غازي",
            "كشاف يد كبير"
          ],
          "reasons": [
            "يحفظ البرودة فعلاً",
            "نيدري دايم ياكل ويشرب",
            "كان معه كشاف بالمطر"
          ]
        },
        {
          "key": "mix-truman-face",
          "variant": "plan",
          "difficulty": "hard",
          "brief": "Truman cuts features out of women's magazines to rebuild Sylvia's face. (sources in content-sources/movies/movies-mix/mix-why.json). Text question, no picture.",
          "subject": [
            "The Truman Show"
          ],
          "readings": [
            {
              "source": "spoilertown.com",
              "url": "https://spoilertown.com/the-truman-show-1998",
              "quote": "He collects magazine clippings and assembles her face from fragments."
            },
            {
              "source": "imsdb.com",
              "url": "https://imsdb.com/scripts/Truman-Show,-The.html",
              "quote": "from photographs of YOUNG WOMEN in the magazine's advertisements, Truman has been able to improvise a composite picture of Sylvia."
            }
          ],
          "prompt": "في «The Truman Show»، كيف ترومان كان يحاول يرجّع شكل وجه سيلفيا؟",
          "options": [
            "يجمع قصاصات من المجلات",
            "يرسمها على ورق شغله",
            "يدور صورتها بألبوم الجامعة",
            "يوصفها لرسام بالشارع"
          ],
          "reasons": [
            "الرسم أول شي يجي بالبال",
            "تعارفوا أيام الدراسة",
            "رسامين الشوارع بكل مدينة"
          ]
        },
        {
          "key": "mix-terminal-quarters",
          "variant": "plan",
          "difficulty": "easy",
          "brief": "Viktor earns quarters for food by returning luggage carts. (sources in content-sources/movies/movies-mix/mix-why.json). Text question, no picture.",
          "subject": [
            "The Terminal"
          ],
          "readings": [
            {
              "source": "popmatters.com",
              "url": "https://www.popmatters.com/terminal-2004-2496250916.html",
              "quote": "collects luggage carts to retrieve quarters, spent at Burger King"
            },
            {
              "source": "spoilertown.com",
              "url": "https://spoilertown.com/the-terminal-2004",
              "quote": "He discovers how to earn quarters for food by returning luggage carts."
            }
          ],
          "prompt": "في «The Terminal»، كيف فيكتور جمع أول فلوس ياكل فيها بالمطار؟",
          "options": [
            "يرجّع عربات الشنط",
            "يغسل صحون المطعم",
            "يترجم للمسافرين",
            "يلمّع أحذية المسافرين"
          ],
          "reasons": [
            "المطار مليان مطاعم",
            "يترجم مرة بمشهد مشهور",
            "شغلة قديمة بالمطارات"
          ]
        },
        {
          "key": "mix-terminal-english",
          "variant": "plan",
          "difficulty": "medium",
          "brief": "Viktor learns English by comparing the same guidebook in two languages. (sources in content-sources/movies/movies-mix/mix-why.json). Text question, no picture.",
          "subject": [
            "The Terminal"
          ],
          "readings": [
            {
              "source": "spoilertown.com",
              "url": "https://spoilertown.com/the-terminal-2004",
              "quote": "By comparing his Krakozhian-language Fodor’s guide with the English version in a bookshop, he even teaches himself the language."
            },
            {
              "source": "Fandom",
              "url": "https://movies.fandom.com/wiki/The_Terminal",
              "quote": "Viktor begins reading an English version of his New York guidebook, which is in his own language, so that he can learn English."
            }
          ],
          "prompt": "في «The Terminal»، كيف فيكتور علّم نفسه الإنجليزي؟",
          "options": [
            "قارن دليل سياحي بلغتين",
            "ردد إعلانات المطار",
            "حفظ لوحات المحلات",
            "تعلم من عامل النظافة العجوز"
          ],
          "reasons": [
            "الإعلانات ما توقف طول اليوم",
            "عايش بين المحلات",
            "عامل النظافة يصير صاحبه"
          ]
        },
        {
          "key": "mix-esb-garbage",
          "variant": "plan",
          "difficulty": "hard",
          "brief": "Hidden on the Star Destroyer, the Falcon detaches and drifts away with the fleet's dumped garbage. (sources in content-sources/movies/movies-mix/mix-why.json). Text question, no picture.",
          "subject": [
            "The Empire Strikes Back"
          ],
          "readings": [
            {
              "source": "Fandom",
              "url": "https://starwars.fandom.com/wiki/Star_Wars:_Episode_V_The_Empire_Strikes_Back",
              "quote": "the Rebels wait for the ship to do its standard dump of refuse before jumping, then detach to float away with it."
            },
            {
              "source": "filmsite.org",
              "url": "https://www.filmsite.org/empi3.html",
              "quote": "Han rightfully guesses that the Imperial fleet will dump its garbage before entering light-speed, and they will be detached among other debris."
            }
          ],
          "prompt": "في «The Empire Strikes Back»، كيف هان سولو انسحب من أسطول الإمبراطورية وهو لاصق بسفينتهم؟",
          "options": [
            "طفا مع نفاياتهم المرمية",
            "لبس هو وليا بدل جنودهم",
            "أرسل لهم إشارة استسلام مزيفة",
            "عطّل الرادار وطار عكسهم"
          ],
          "reasons": [
            "سووها بالفيلم الأول",
            "الاستسلام كان اقتراح الروبوت",
            "الرادار هو أكبر خوفه"
          ]
        },
        {
          "key": "mix-gump-boat",
          "variant": "plan",
          "difficulty": "medium",
          "brief": "Forrest pays for his shrimping boat with the money from endorsing ping-pong paddles. (sources in content-sources/movies/movies-mix/mix-why.json). Text question, no picture.",
          "subject": [
            "Forrest Gump"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Forrest_Gump",
              "quote": "endorses a ping-pong paddle manufacturer, using the earnings to buy a shrimping boat in Bayou La Batre"
            },
            {
              "source": "Shmoop",
              "url": "https://www.shmoop.com/study-guides/forrest-gump/tom-hanks-timeline.html",
              "quote": "makes a boatload of money by endorsing a certain type of ping-pong paddle—and he uses the dough to buy an actual shrimping boat"
            }
          ],
          "prompt": "في «Forrest Gump»، من وين جاب فورست فلوس قارب الجمبري؟",
          "options": [
            "إعلان لمضارب بنق بونق",
            "مكافأة وسام الشجاعة بالحرب",
            "ورث من عايلة بوبا",
            "راتبه من فريق الكرة"
          ],
          "reasons": [
            "فعلاً أخذ وسام من الرئيس",
            "القارب كان حلم بوبا",
            "لعب كرة أيام الجامعة"
          ]
        },
        {
          "key": "mix-home-party",
          "variant": "plan",
          "difficulty": "easy",
          "brief": "Kevin fools the burglars with moving mannequins and a cardboard figure behind the windows. (sources in content-sources/movies/movies-mix/mix-why.json). Text question, no picture.",
          "subject": [
            "Home Alone"
          ],
          "readings": [
            {
              "source": "filmsite.org",
              "url": "https://www.filmsite.org/homealone.html",
              "quote": "life-sized cardboard cut-out (and mannequin) in the windows to make it appear that there were silhouettes of people attending a party that evening"
            },
            {
              "source": "Fandom",
              "url": "https://homealone.fandom.com/wiki/Home_Alone",
              "quote": "Kevin had previously cut the poster out to make him look like a person at the party the previous night and had him going around on a train."
            }
          ],
          "prompt": "في «Home Alone»، كيف كيفن أوهم الحرامية إن البيت فيه حفلة؟",
          "options": [
            "حرّك مجسمات ورا الشبابيك",
            "عزم عيال الحارة كلهم عنده",
            "شغّل تلفزيون بكل غرفة",
            "وقف سيارات قدام البيت"
          ],
          "reasons": [
            "حفلة لازم لها ناس",
            "استخدم صوت الفيلم مرة ثانية",
            "السيارات علامة ضيوف"
          ]
        },
        {
          "key": "mix-inception-airline",
          "variant": "plan",
          "difficulty": "medium",
          "brief": "To give the team the cabin alone with Fischer, Saito buys the whole airline. (sources in content-sources/movies/movies-mix/mix-why.json). Text question, no picture.",
          "subject": [
            "Inception"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Inception",
              "quote": "Saito buys the airline for Robert's commercial flight to America."
            },
            {
              "source": "Wikiquote",
              "url": "https://en.wikiquote.org/wiki/Inception",
              "quote": "I bought the airline."
            }
          ],
          "prompt": "في «Inception»، كيف سايتو ضمن للفريق مقصورة الطيارة مع فيشر؟",
          "options": [
            "اشترى شركة الطيران",
            "حجز كل المقاعد",
            "رشى طاقم الطيارة",
            "جاب لهم طيارته الخاصة"
          ],
          "reasons": [
            "الحل الأسهل لرجل غني",
            "المضيفة فعلاً كانت معهم",
            "سايتو عنده طيارة خاصة"
          ]
        }
      ]
    },
    {
      "familyKey": "mix-moments",
      "name": "وش صار بعدها؟",
      "description": "لحظة من أفلام عالمية مشهورة ينوصف فيها المشهد بسطر، والسؤال وش صار بعدها أو وش التفصيلة الغريبة اللي كانت فيه. الخيارات الغلط أشياء ممكن تصير في نفس المشهد. السؤال وجوابه من bank بالحرف (content-sources/movies/movies-mix/mix-moments.json)، وممنوع أي حقيقة برا البنك.",
      "playerSolve": "يرجّع المشهد في باله ويختار اللي صار فعلاً على الشاشة.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "LOW",
      "mechanicFit": {
        "laqatha": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "status": "active",
      "variants": [
        {
          "key": "next-move",
          "name": "وش صار بعدها؟",
          "brief": "A scene is set up in one line; what came next on screen؛ السؤال من bank بالحرف.",
          "evidenceType": "none",
          "capacity": 5
        },
        {
          "key": "odd-detail",
          "name": "التفصيلة الغريبة",
          "brief": "A small odd thing seen on screen that viewers remember؛ السؤال من bank بالحرف.",
          "evidenceType": "none",
          "capacity": 7
        }
      ],
      "bank": [
        {
          "key": "mix-raiders-sword",
          "variant": "next-move",
          "difficulty": "easy",
          "brief": "A swordsman shows off with his blade and Indy simply pulls a gun and shoots him. (sources in content-sources/movies/movies-mix/mix-moments.json). Text question, no picture.",
          "subject": [
            "Raiders of the Lost Ark",
            "إنديانا جونز",
            "Indiana Jones"
          ],
          "readings": [
            {
              "source": "spoilertown.com",
              "url": "https://spoilertown.com/raiders-of-the-lost-ark-1981",
              "quote": "A robed swordsman blocks Indy’s path, twirls his blade with great ceremony, and Indy simply shoots him."
            },
            {
              "source": "filmsite.org",
              "url": "https://www.filmsite.org/raid2.html",
              "quote": "Without hesitation or the slightest bit of fair play, and without bothering to reach for his whip, Indy reaches for his gun and shoots his opponent down."
            }
          ],
          "prompt": "في أول فيلم «Indiana Jones»، رجال استعرض بسيفه قدامه بالسوق. وش سوى إندي؟",
          "options": [
            "طلّع مسدسه وأطلق",
            "سحب السيف بالكرباج",
            "أخذ سيف من البسطة",
            "رمى عليه سلة فواكه"
          ],
          "reasons": [
            "الكرباج سلاحه المعروف",
            "متوقع قتال سيوف طويل",
            "السوق مليان بسطات"
          ]
        },
        {
          "key": "mix-esb-cave",
          "variant": "next-move",
          "difficulty": "easy",
          "brief": "The asteroid cave where the Falcon hides turns out to be the inside of a giant space worm. (sources in content-sources/movies/movies-mix/mix-moments.json). Text question, no picture.",
          "subject": [
            "The Empire Strikes Back"
          ],
          "readings": [
            {
              "source": "filmsite.org",
              "url": "https://www.filmsite.org/empi3.html",
              "quote": "it becomes clear that the cave is a creature - they are in the gullet of a giant space worm with enormous teeth!"
            },
            {
              "source": "Fandom",
              "url": "https://starwars.fandom.com/wiki/Star_Wars:_Episode_V_The_Empire_Strikes_Back",
              "quote": "Solo and his companions are forced to escape what turns out not to be a cavern, but the inside of a titanic Exogorth"
            }
          ],
          "prompt": "في «The Empire Strikes Back»، هان سولو خبّى مركبته بكهف داخل كويكب. وش طلع الكهف؟",
          "options": [
            "جوف دودة عملاقة",
            "قاعدة سرية للإمبراطورية",
            "فوهة بركان نشط",
            "مقبرة سفن قديمة"
          ],
          "reasons": [
            "الإمبراطورية كانت تلاحقه",
            "الأرض كانت تهتز",
            "مكان مناسب لسفن ضايعة"
          ]
        },
        {
          "key": "mix-esb-tauntaun",
          "variant": "next-move",
          "difficulty": "easy",
          "brief": "Han cuts open his dead tauntaun and puts Luke inside to keep him from freezing. (sources in content-sources/movies/movies-mix/mix-moments.json). Text question, no picture.",
          "subject": [
            "The Empire Strikes Back"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/The_Empire_Strikes_Back",
              "quote": "Han Solo discovers Luke and insulates him against the weather inside a tauntaun carcass"
            },
            {
              "source": "filmsite.org",
              "url": "https://www.filmsite.org/empi2.html",
              "quote": "Solo drags the delusionary Luke to the beast's side, cuts open its belly"
            }
          ],
          "prompt": "في «The Empire Strikes Back»، لوك كان بيموت من البرد بالثلج. وش سوى هان سولو؟",
          "options": [
            "دخّله ببطن حيوان ميت",
            "حفر له حفرة بالثلج",
            "ولّع نار بسيف الليزر",
            "غطاه بجناح مركبة"
          ],
          "reasons": [
            "طريقة معروفة بالثلوج",
            "السيف كان بيده فعلاً",
            "متوقع يلقى حطام حوله"
          ]
        },
        {
          "key": "mix-shawshank-record",
          "variant": "next-move",
          "difficulty": "medium",
          "brief": "When the library donation arrives, Andy locks himself in and plays an opera record to the whole prison. (sources in content-sources/movies/movies-mix/mix-moments.json). Text question, no picture.",
          "subject": [
            "The Shawshank Redemption"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/The_Shawshank_Redemption",
              "quote": "the legislature sends a library donation that includes a recording of The Marriage of Figaro; Andy plays an excerpt over the public address system"
            },
            {
              "source": "filmsite.org",
              "url": "https://www.filmsite.org/shaw2.html",
              "quote": "he places the record Duettino: Sull'Aria on a phonograph player in the office, locks the doors and broadcasts the opera on the P.A. system"
            }
          ],
          "prompt": "في «The Shawshank Redemption»، آندي لقى أسطوانات مع كتب المكتبة. وش سوى؟",
          "options": [
            "شغّل أوبرا للسجن كله",
            "خبّاها عن الحراس",
            "باعها لواحد من المساجين",
            "أهداها للمساجين القدام"
          ],
          "reasons": [
            "الحراس يصادرون أي شي",
            "المساجين يبيعون ويشترون بينهم",
            "آندي كريم مع المساجين"
          ]
        },
        {
          "key": "mix-jaws-fin",
          "variant": "next-move",
          "difficulty": "medium",
          "brief": "The crowd panics at a fin on the Fourth of July, but it is a prank by boys with a fake fin. (sources in content-sources/movies/movies-mix/mix-moments.json). Text question, no picture.",
          "subject": [
            "Jaws"
          ],
          "readings": [
            {
              "source": "Fandom",
              "url": "https://jaws.fandom.com/wiki/Jaws",
              "quote": "a dorsal fin is sighted, causing mass panic, only for it to come on land and be discovered to be made of plastic — it was a prank orchestrated by local teenagers."
            },
            {
              "source": "filmsite.org",
              "url": "https://www.filmsite.org/jaws3.html",
              "quote": "But the \"shark\" is only a fake - a large cardboard fin propelled in the water as a hoax by boys wearing half-wetsuits and snorkeling masks."
            }
          ],
          "prompt": "في «Jaws»، الناس هربوا من زعنفة قرش بعيد الاستقلال الأمريكي. وش طلعت؟",
          "options": [
            "زعنفة مزيفة مع ولدين",
            "دلفين صغير ضايع",
            "لوح تزلج مقلوب",
            "غواص من الشرطة"
          ],
          "reasons": [
            "زعنفة الدلفين تشبه القرش",
            "الشاطئ مليان ألواح",
            "الشرطة كانت تراقب البحر"
          ]
        },
        {
          "key": "mix-titanic-suit",
          "variant": "odd-detail",
          "difficulty": "medium",
          "brief": "Molly Brown lends Jack the evening suit she had bought for her son. (sources in content-sources/movies/movies-mix/mix-moments.json). Text question, no picture.",
          "subject": [
            "Titanic"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Titanic_(1997_film)",
              "quote": "She is friendly to Jack and lends him a suit of evening clothes (bought for her son) when he is invited to dinner in the first-class dining saloon."
            },
            {
              "source": "Fandom",
              "url": "https://jamescameronstitanic.fandom.com/wiki/Jack_Dawson",
              "quote": "Molly Brown, a feisty and kind-hearted passenger, took Jack under her wing and lent him a tuxedo originally intended for her son."
            }
          ],
          "prompt": "في «Titanic»، من وين جاب جاك بدلة عشاء الدرجة الأولى؟",
          "options": [
            "مولي جابتها لولدها وسلّفته",
            "روز أخذتها من دولاب كال",
            "خيّطها خياط السفينة",
            "استعارها من نادل السفينة"
          ],
          "reasons": [
            "روز تبيه يحضر العشاء",
            "أغنياء السفينة عندهم خياطين",
            "النادل يلبس بدلة رسمية"
          ]
        },
        {
          "key": "mix-titanic-excuse",
          "variant": "odd-detail",
          "difficulty": "medium",
          "brief": "To cover for the rescue, Rose says she slipped while leaning over to see the propellers. (sources in content-sources/movies/movies-mix/mix-moments.json). Text question, no picture.",
          "subject": [
            "Titanic"
          ],
          "readings": [
            {
              "source": "Fandom",
              "url": "https://jamescameronstitanic.fandom.com/wiki/Rose_DeWitt_Bukater",
              "quote": "remarking she had slipped while she had been trying to view the propellers and Jack had saved her."
            },
            {
              "source": "imsdb.com",
              "url": "https://imsdb.com/scripts/Titanic.html",
              "quote": "I was leaning way over, to see the... ah... propellers. And I slipped and I would have gone overboard"
            }
          ],
          "prompt": "في «Titanic»، وش العذر اللي قالته روز عن وقفتها عند سور السفينة؟",
          "options": [
            "كانت تبي تشوف المراوح",
            "كانت تبي تشوف الدلافين",
            "طاح عقدها وحاولت تلحقه",
            "داخت من هزة السفينة"
          ],
          "reasons": [
            "الدلافين تطلع بمشهد ثاني",
            "العقد أهم غرض بالفيلم",
            "كثير ناس يدوخون بالسفن"
          ]
        },
        {
          "key": "mix-matrix-phone",
          "variant": "odd-detail",
          "difficulty": "medium",
          "brief": "Neo gets Morpheus' phone at his desk in a delivery envelope; it rings as soon as he opens it. (sources in content-sources/movies/movies-mix/mix-moments.json). Text question, no picture.",
          "subject": [
            "The Matrix"
          ],
          "readings": [
            {
              "source": "filmsite.org",
              "url": "https://www.filmsite.org/matrix.html",
              "quote": "In his bare greenish-tinged cubicle, Neo received a FedEx envelope - inside was a ringing Nokia cellphone with Morpheus on the line"
            },
            {
              "source": "imsdb.com",
              "url": "https://imsdb.com/scripts/Matrix,-The.html",
              "quote": "the Fedex guy hands him the softpak. FEDEX Have a nice day. He opens the bag. Inside is a CELLULAR PHONE."
            }
          ],
          "prompt": "في «The Matrix»، كيف وصل لنيو الجوال اللي كلّمه منه مورفيوس بالدوام؟",
          "options": [
            "بظرف مع مندوب توصيل",
            "لقاه بدرج مكتبه",
            "أعطته ترينيتي بالمصعد",
            "كان داخل كتاب مجوف"
          ],
          "reasons": [
            "كأن أحد دخل قبله",
            "ترينيتي هي اللي وصلت له",
            "عنده كتاب يخبي فيه"
          ]
        },
        {
          "key": "mix-truman-rain",
          "variant": "odd-detail",
          "difficulty": "medium",
          "brief": "The rain machine misses: it rains on Truman alone. (sources in content-sources/movies/movies-mix/mix-moments.json). Text question, no picture.",
          "subject": [
            "The Truman Show"
          ],
          "readings": [
            {
              "source": "Fandom",
              "url": "https://movies.fandom.com/wiki/The_Truman_Show",
              "quote": "Truman starts to notice strange occurs, like a spotlight falling from a clear sky, rain showering only on him"
            },
            {
              "source": "spoilertown.com",
              "url": "https://spoilertown.com/the-truman-show-1998",
              "quote": "Rain falls only on him, briefly, before the weather team corrects its targeting."
            }
          ],
          "prompt": "في «The Truman Show»، وش كان غريب بالمطر اللي خلّى ترومان يشك؟",
          "options": [
            "ينزل عليه هو بس",
            "ينزل بنفس الساعة يومياً",
            "طعمه مالح مثل البحر",
            "يوقف إذا رفع راسه"
          ],
          "reasons": [
            "البرنامج كله بجدول",
            "القبة جنب البحر",
            "المخرج يشوفه ويتحكم"
          ]
        },
        {
          "key": "mix-mib-sugar",
          "variant": "odd-detail",
          "difficulty": "medium",
          "brief": "The bug wearing Edgar's skin walks in and asks his wife for sugar in water. (sources in content-sources/movies/movies-mix/mix-moments.json). Text question, no picture.",
          "subject": [
            "Men in Black"
          ],
          "readings": [
            {
              "source": "Fandom",
              "url": "https://meninblack.fandom.com/wiki/Men_in_Black_(film)",
              "quote": "He asks for sugar water, and then freaks Beatrice out so he can get away."
            },
            {
              "source": "imsdb.com",
              "url": "https://imsdb.com/scripts/Men-in-Black.html",
              "quote": "(CONT'D) In water. Frightened, she takes a glass of water from the table. She dumps some of the sugar into it. EDGAR (CONT'D) More. She puts more, till the glass is brimming."
            }
          ],
          "prompt": "في «Men in Black»، الحشرة لبست جلد المزارع إدغار ودخلت البيت. وش طلبت من زوجته؟",
          "options": [
            "موية مليانة سكر",
            "لحم ني من الثلاجة",
            "حليب دافي بعسل",
            "بيض بقشره"
          ],
          "reasons": [
            "وحش ومتوقع ياكل لحم",
            "شي حلو يناسب الحشرات",
            "أكل غريب يناسب المشهد"
          ]
        },
        {
          "key": "mix-gump-elvis",
          "variant": "odd-detail",
          "difficulty": "easy",
          "brief": "Elvis, a guest at the Gump house, copies the way Forrest dances in his leg braces. (sources in content-sources/movies/movies-mix/mix-moments.json). Text question, no picture.",
          "subject": [
            "Forrest Gump"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Forrest_Gump",
              "quote": "Among their tenants is Elvis Presley, who incorporates Forrest's jerky dance movements into his performances."
            },
            {
              "source": "filmsite.org",
              "url": "https://www.filmsite.org/forrestgump.html",
              "quote": "while growing up with the restrictive leg braces, Forrest danced with hip gyrations for a guitar-playing housemate (Peter Dobson) - who later became famed RnR singer Elvis Presley with the same dance moves"
            }
          ],
          "prompt": "في «Forrest Gump»، فورست الصغير هو السبب بحركة مشهورة لإلفيس. وش كان أصلها؟",
          "options": [
            "رقصه بدعامات رجوله",
            "ركضه من المتنمرين",
            "جلسته على الكرسي",
            "طريقته بلعب البنق بونق"
          ],
          "reasons": [
            "الركض أشهر شي فيه",
            "الكرسي صورة الفيلم",
            "حركاته باللعب سريعة"
          ]
        },
        {
          "key": "mix-bttf-calvin",
          "variant": "odd-detail",
          "difficulty": "medium",
          "brief": "Young Lorraine calls Marty Calvin Klein because she read it on his underwear. (sources in content-sources/movies/movies-mix/mix-moments.json). Text question, no picture.",
          "subject": [
            "Back to the Future"
          ],
          "readings": [
            {
              "source": "Fandom",
              "url": "https://backtothefuture.fandom.com/wiki/Back_to_the_Future",
              "quote": "she likes the stranger, who she calls \"Calvin Klein\" because she sees the name on his underwear."
            },
            {
              "source": "syfy.com",
              "url": "https://www.syfy.com/syfy-wire/back-to-the-future-best-time-travel-jokes",
              "quote": "“It’s all over your underwear,” the future Mrs. Lorraine McFly (Lea Thompson) points out, referring to the Calvin Klein brand underwear he’s sporting."
            }
          ],
          "prompt": "في «Back to the Future»، ليش لورين الشابة كانت تنادي مارتي «كالفن كلاين»؟",
          "options": [
            "قرته على ملابسه الداخلية",
            "قال لها إنه اسمه",
            "يشبه عارض مشهور",
            "لقته مكتوب ببطاقة محفظته"
          ],
          "reasons": [
            "مارتي يخبي اسمه الحقيقي",
            "الاسم ماركة أزياء",
            "طبيعي تدور هويته وهو نايم"
          ]
        }
      ]
    },
    {
      "familyKey": "mix-rules",
      "name": "قانون الفيلم",
      "description": "قانون يقوله الفيلم نفسه عن عالمه، أو سر غرض مشهور فيه، من أفلام عالمية مشهورة. اللي ما شاف الفيلم يخمّن، واللي شافه يتذكر الشرح. السؤال وجوابه من bank بالحرف (content-sources/movies/movies-mix/mix-rules.json)، وممنوع أي حقيقة برا البنك.",
      "playerSolve": "يتذكر كيف شرح الفيلم القانون أو الغرض ويفرّقه عن تفسير يبان منطقي بس ما قاله الفيلم.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "LOW",
      "mechanicFit": {
        "laqatha": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "status": "active",
      "variants": [
        {
          "key": "world-rule",
          "name": "وش القانون؟",
          "brief": "A rule the film itself states for its world؛ السؤال من bank بالحرف.",
          "evidenceType": "none",
          "capacity": 7
        },
        {
          "key": "object-secret",
          "name": "وش سر الغرض؟",
          "brief": "What a remembered object or code word really is, does or hides؛ السؤال من bank بالحرف.",
          "evidenceType": "none",
          "capacity": 4
        }
      ],
      "bank": [
        {
          "key": "mix-matrix-dejavu",
          "variant": "world-rule",
          "difficulty": "easy",
          "brief": "Deja vu is a glitch that shows when something in the Matrix has been changed. (sources in content-sources/movies/movies-mix/mix-rules.json). Text question, no picture.",
          "subject": [
            "The Matrix"
          ],
          "readings": [
            {
              "source": "Fandom",
              "url": "https://matrix.fandom.com/wiki/Cypher",
              "quote": "déjà vu is a glitch in the Matrix caused when something is changed."
            },
            {
              "source": "filmsite.org",
              "url": "https://www.filmsite.org/matrix3.html",
              "quote": "Whoa, deja vu!\" - Trinity interpreted it as a \"glitch in the Matrix when they change something.\""
            }
          ],
          "prompt": "في «The Matrix»، نيو شاف نفس القطة تمر مرتين. وش يعني هذا عندهم؟",
          "options": [
            "المصفوفة تغيّر فيها شي",
            "أحد يراقبهم من بعيد",
            "نيو بدأ يصحى",
            "باقي دقايق ويوصل الوكلاء"
          ],
          "reasons": [
            "الوكلاء يلاحقونهم طول الفيلم",
            "نيو توه يكتشف قدراته",
            "الوكلاء جو بعدها فوراً"
          ]
        },
        {
          "key": "mix-wick-hotel",
          "variant": "world-rule",
          "difficulty": "easy",
          "brief": "The Continental is neutral ground: no killing business may be done inside it. (sources in content-sources/movies/movies-mix/mix-rules.json). Text question, no picture.",
          "subject": [
            "John Wick"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/John_Wick_(film)",
              "quote": "a luxurious hotel that serves as neutral ground for the underworld and where conducting criminal business is strictly forbidden."
            },
            {
              "source": "Fandom",
              "url": "https://johnwick.fandom.com/wiki/John_Wick_(film)",
              "quote": "the Continental Hotel, which caters to the criminal underworld and forbids any \"business\" from being conducted on the premises."
            }
          ],
          "prompt": "في «John Wick»، وش أهم قانون بفندق الكونتيننتال؟",
          "options": [
            "ممنوع أي شغل اغتيال داخله",
            "ممنوع تدخل بسلاحك",
            "ممنوع تكشف اسمك الحقيقي",
            "ممنوع تجلس فيه أكثر من ليلة"
          ],
          "reasons": [
            "فندق محايد بين قتلة",
            "كلهم مطلوبين ومتخفين",
            "يشبه الملاجئ السرية"
          ]
        },
        {
          "key": "mix-terminator-naked",
          "variant": "world-rule",
          "difficulty": "easy",
          "brief": "The time machine only carries living tissue, so travellers arrive with no clothes or weapons. (sources in content-sources/movies/movies-mix/mix-rules.json). Text question, no picture.",
          "subject": [
            "The Terminator"
          ],
          "readings": [
            {
              "source": "Fandom",
              "url": "https://terminator.fandom.com/wiki/The_Terminator",
              "quote": "the time machine Skynet uses is only capable of sending organic matter (clothes, weapons, etc. can't be sent back), any being using the time machine must travel nude."
            },
            {
              "source": "Wikiquote",
              "url": "https://en.wikiquote.org/wiki/The_Terminator",
              "quote": "You go naked. Something about the field generated by a living organism. Nothing dead will go."
            }
          ],
          "prompt": "في «The Terminator»، ليش اللي يسافر بالزمن يوصل بدون ملابس ولا سلاح؟",
          "options": [
            "الآلة تنقل الأنسجة الحية بس",
            "الحرارة تحرق أي شي معه",
            "عشان ما يغيّر الماضي",
            "الوزن الزايد يعطّل آلة السفر بالزمن"
          ],
          "reasons": [
            "وصولهم معه برق ونار",
            "قصة الفيلم عن تغيير الماضي",
            "سبب علمي يبان منطقي"
          ]
        },
        {
          "key": "mix-t2-shapes",
          "variant": "world-rule",
          "difficulty": "hard",
          "brief": "The T-1000 cannot form complex machines: guns and bombs have chemicals and moving parts. (sources in content-sources/movies/movies-mix/mix-rules.json). Text question, no picture.",
          "subject": [
            "Terminator 2",
            "Terminator 2: Judgment Day"
          ],
          "readings": [
            {
              "source": "Wikiquote",
              "url": "https://en.wikiquote.org/wiki/Terminator_2:_Judgment_Day",
              "quote": "It can't form complex machines. Guns and explosives have chemicals, moving parts. It doesn't work that way."
            },
            {
              "source": "Fandom",
              "url": "https://terminator.fandom.com/wiki/T-1000",
              "quote": "The T-1000 cannot mimic any complex systems, which may have moving parts or chemicals, like guns or explosives."
            }
          ],
          "prompt": "في «Terminator 2»، الروبوت السائل يتشكل بأي شي تقريباً. وش اللي ما يقدر يصيره؟",
          "options": [
            "آلة فيها قطع متحركة",
            "شخص لمسه قبل شوي",
            "بلاط أرضية المكان",
            "سكين طويلة بيده"
          ],
          "reasons": [
            "لازم يلمس الشي قبل يقلده",
            "البلاط جماد وملوّن",
            "يستخدم يده كسلاح"
          ]
        },
        {
          "key": "mix-dune-walk",
          "variant": "world-rule",
          "difficulty": "medium",
          "brief": "Sandworms are drawn to rhythm, so people cross the sand with irregular steps. (sources in content-sources/movies/movies-mix/mix-rules.json). Text question, no picture.",
          "subject": [
            "Dune"
          ],
          "readings": [
            {
              "source": "Wikiquote",
              "url": "https://en.wikiquote.org/wiki/Dune_(2021_film)",
              "quote": "To avoid making rhythmic noises, which attract the sandworms, the Fremen cross desert spaces using the sandwalk, a dance-like motion with irregular rhythm"
            },
            {
              "source": "imsdb.com",
              "url": "https://imsdb.com/scripts/Dune-Part-One.html",
              "quote": "the native tribes of Arrakis, use the sandwalk to avoid worm attacks. Sandworms are drawn to rhythmic noises. The sandwalk is designed to emulate the natural sounds of the desert"
            }
          ],
          "prompt": "في «Dune»، كيف لازم تمشي بالصحراء عشان ما تجيك الدودة؟",
          "options": [
            "بخطوات ما لها إيقاع",
            "بخطوات سريعة وخفيفة",
            "حافي على أطراف رجولك",
            "بخط مستقيم بعيد عن الصخور"
          ],
          "reasons": [
            "الخفة تبان أهدى",
            "الحافي صوته أقل",
            "الصخور تبان خطر"
          ]
        },
        {
          "key": "mix-museum-sunrise",
          "variant": "world-rule",
          "difficulty": "medium",
          "brief": "Any exhibit that is outside the museum at sunrise turns to dust. (sources in content-sources/movies/movies-mix/mix-rules.json). Text question, no picture.",
          "subject": [
            "Night at the Museum"
          ],
          "readings": [
            {
              "source": "Fandom",
              "url": "https://movies.fandom.com/wiki/Night_at_the_Museum",
              "quote": "If the exhibits are outside the museum during sunrise, they turn to dust."
            },
            {
              "source": "moriareviews.com",
              "url": "https://www.moriareviews.com/fantasy/night-at-the-museum-2006.htm",
              "quote": "leaving him with the warning that if any of the exhibits ever escape into the outside world they will turn to dust."
            }
          ],
          "prompt": "في «Night at the Museum»، وش يصير للمعروض لو طلعت عليه الشمس وهو برا المتحف؟",
          "options": [
            "يتحول لغبار",
            "يرجع تمثال مكانه",
            "يصير إنسان للأبد",
            "ينسى كل اللي صار"
          ],
          "reasons": [
            "داخل المتحف يرجعون جماد",
            "حلم أغلب المعروضات",
            "نهاية معروفة بقصص السحر"
          ]
        },
        {
          "key": "mix-inception-limbo",
          "variant": "world-rule",
          "difficulty": "medium",
          "brief": "Under the strong sedative, dying in the dream does not wake you; it sends you to limbo. (sources in content-sources/movies/movies-mix/mix-rules.json). Text question, no picture.",
          "subject": [
            "Inception"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Inception",
              "quote": "while dying in a dream usually awakens dreamers, Yusuf's sedatives will instead send them into \"Limbo\", a world of raw subconscious and extreme time dilation"
            },
            {
              "source": "Fandom",
              "url": "https://inception.fandom.com/wiki/Inception",
              "quote": "due to the strength of Yusuf's sedative, dying in the dream will send them into limbo, a deep subconscious level where they may lose their grip on reality and be trapped indefinitely."
            }
          ],
          "prompt": "في «Inception»، الموت بالحلم يصحّيك. بس وش يصير لو أنت تحت المخدر القوي؟",
          "options": [
            "تنزل لعالم أعمق وتضيع",
            "تموت بالواقع بعد",
            "تنتقل لحلم زميلك",
            "ينعاد الحلم من أوله"
          ],
          "reasons": [
            "قاعدة معروفة بأفلام ثانية",
            "يتنقلون بين أحلام بعض",
            "تكرار الحلم يبان منطقي"
          ]
        },
        {
          "key": "mix-raiders-medal",
          "variant": "object-secret",
          "difficulty": "hard",
          "brief": "The Nazis copied only one side of the medallion, so their staff was too long and they dug in the wrong place. (sources in content-sources/movies/movies-mix/mix-rules.json). Text question, no picture.",
          "subject": [
            "Raiders of the Lost Ark",
            "إنديانا جونز",
            "Indiana Jones"
          ],
          "readings": [
            {
              "source": "spoilertown.com",
              "url": "https://spoilertown.com/raiders-of-the-lost-ark-1981",
              "quote": "Toht’s burned palm copied only one side, while the other side tells seekers to shorten the staff out of respect for God. So the Nazis built their staff too long. They are digging in the wrong place."
            },
            {
              "source": "filmsite.org",
              "url": "https://www.filmsite.org/raid2.html",
              "quote": "You said their headpiece only had markings on one side. Are you absolutely sure? (Sallah nods.) Belloq's staff is too long. Sallah and Jones: They're digging in the wrong place!"
            }
          ],
          "prompt": "في أول فيلم «Indiana Jones»، وش الغلط بنسخة الميدالية اللي مع الألمان؟",
          "options": [
            "ناقصها كلام الوجه الثاني",
            "منقوشة بالمقلوب",
            "أصغر من الأصلية",
            "حجرها ما يعكس ضوء الشمس"
          ],
          "reasons": [
            "أخذوها من حرق بالكف",
            "النسخ عادة ما تضبط",
            "الضوء هو اللي يكشف المكان"
          ]
        },
        {
          "key": "mix-transformers-glasses",
          "variant": "object-secret",
          "difficulty": "medium",
          "brief": "The glasses of Sam's ancestor carry the imprinted location of the AllSpark. (sources in content-sources/movies/movies-mix/mix-rules.json). Text question, no picture.",
          "subject": [
            "Transformers"
          ],
          "readings": [
            {
              "source": "Fandom",
              "url": "https://transformers.fandom.com/wiki/Transformers_(film)",
              "quote": "Archibald's eye glasses are imprinted with the coordinates to the AllSpark's location."
            },
            {
              "source": "spoilertown.com",
              "url": "https://spoilertown.com/transformers-2007",
              "quote": "unknowingly imprinted the location of the AllSpark on his glasses."
            }
          ],
          "prompt": "في «Transformers»، ليش الروبوتات كلها تبي نظارة جد سام؟",
          "options": [
            "انطبع عليها مكان المكعب",
            "عدستها تكشف المتخفين",
            "مصنوعة من معدن كوكبهم",
            "تشغّل قائدهم المتجمد"
          ],
          "reasons": [
            "الروبوتات تتخفى كسيارات",
            "كل قطعهم من كوكب ثاني",
            "الجد هو اللي لقى القائد"
          ]
        },
        {
          "key": "mix-mi-gum",
          "variant": "object-secret",
          "difficulty": "medium",
          "brief": "The gum Ethan carries is a disguised explosive, and he blows up the restaurant aquarium with it. (sources in content-sources/movies/movies-mix/mix-rules.json). Text question, no picture.",
          "subject": [
            "Mission: Impossible"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Mission:_Impossible_(film)",
              "quote": "Ethan escapes, using a plastic explosive disguised as chewing gum."
            },
            {
              "source": "spoilertown.com",
              "url": "https://spoilertown.com/mission-impossible-1996",
              "quote": "confrontation with Kittridge at the aquarium restaurant (complete with exploding gum"
            }
          ],
          "prompt": "في أول «Mission: Impossible»، وش سر العلكة اللي مع إيثان هنت؟",
          "options": [
            "متفجرات مخفية",
            "جهاز تنصت صغير",
            "منوّم سريع",
            "مفتاح يتشكل بالقفل"
          ],
          "reasons": [
            "الجواسيس يعيشون على التنصت",
            "يخدر الحراس بلقطة ثانية",
            "الفكرة الأصلية كانت للأقفال"
          ]
        },
        {
          "key": "mix-dune-stillsuit",
          "variant": "object-secret",
          "difficulty": "easy",
          "brief": "A stillsuit filters the body's own moisture back into drinking water. (sources in content-sources/movies/movies-mix/mix-rules.json). Text question, no picture.",
          "subject": [
            "Dune"
          ],
          "readings": [
            {
              "source": "spoilertown.com",
              "url": "https://spoilertown.com/dune-2021",
              "quote": "Dr. Liet-Kynes, who explains the stillsuit, a garment that recycles the body’s water."
            },
            {
              "source": "Fandom",
              "url": "https://dune.fandom.com/wiki/Stillsuit",
              "quote": "It consisted of various layers that would absorb the body's moisture through sweating and urination, and then filter the impurities so that drinkable water would be circulated to catchpockets."
            }
          ],
          "prompt": "في «Dune»، وش أهم وظيفة لبدلة أهل الصحراء؟",
          "options": [
            "ترجّع عرقك موية تشربها",
            "تخفي صوتك عن ديدان الرمل",
            "تصد ضربات السكاكين",
            "تكشف لك مكان البهار"
          ],
          "reasons": [
            "الدودة أكبر خطر بالصحراء",
            "الأبطال عندهم دروع قتال",
            "البهار هو كنز الصحراء"
          ]
        }
      ]
    },
    {
      "familyKey": "mix-numbers",
      "name": "أرقام من الشاشة",
      "description": "رقم انقال أو انشاف على الشاشة من أفلام عالمية مشهورة: مدة أو عدد أو عمر أو مبلغ. السؤال يقول رقم مين ومتى، والمؤشر ثابت لكل قالب فما يلمّح للجواب. السؤال وجوابه من bank بالحرف (content-sources/movies/movies-mix/mix-numbers.json)، وممنوع أي حقيقة برا البنك.",
      "playerSolve": "يتذكر المشهد ويقدّر الرقم، والأقرب يفوز.",
      "modality": "numeric-estimation",
      "evidenceType": "none",
      "closestSliderMode": "numeric-range",
      "scalability": "LOW",
      "mechanicFit": {
        "laqatha": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "status": "active",
      "variants": [
        {
          "key": "how-many",
          "name": "كم العدد؟",
          "brief": "A count said or shown on screen. Slider 0 to 40؛ السؤال من bank بالحرف.",
          "closestSliderMode": "numeric-range",
          "evidenceType": "none",
          "capacity": 4
        },
        {
          "key": "how-old-long",
          "name": "كم سنة؟",
          "brief": "A span of years said in the film. Slider 0 to 90؛ السؤال من bank بالحرف.",
          "closestSliderMode": "numeric-range",
          "evidenceType": "none",
          "capacity": 5
        },
        {
          "key": "how-days-hours",
          "name": "كم الوقت؟",
          "brief": "A span of seconds, minutes, hours or days said in the film. Slider 0 to 160؛ السؤال من bank بالحرف.",
          "closestSliderMode": "numeric-range",
          "evidenceType": "none",
          "capacity": 6
        },
        {
          "key": "how-far-much",
          "name": "كم بالضبط؟",
          "brief": "Money, weight, a score or a percentage said on screen. Slider 0 to 100؛ السؤال من bank بالحرف.",
          "closestSliderMode": "numeric-range",
          "evidenceType": "none",
          "capacity": 4
        }
      ],
      "bank": [
        {
          "key": "mix-gump-sodas",
          "variant": "how-many",
          "difficulty": "medium",
          "brief": "Before meeting President Kennedy, Forrest drinks about fifteen Dr Peppers. (sources in content-sources/movies/movies-mix/mix-numbers.json). Text question, no picture.",
          "subject": [
            "Forrest Gump"
          ],
          "readings": [
            {
              "source": "Heroes Wiki",
              "url": "https://hero.fandom.com/wiki/Forrest_Gump",
              "quote": "Forrest (having drank fifteen bottles of Dr Pepper) gave an honest answer"
            },
            {
              "source": "imsdb.com",
              "url": "https://imsdb.com/scripts/Forrest-Gump.html",
              "quote": "they was free, I musta drank me about fifteen Dr. Peppers."
            }
          ],
          "prompt": "في «Forrest Gump»، كم قارورة «دكتور بيبر» شرب فورست قبل ما يقابل الرئيس؟",
          "correctValue": 15,
          "slider": {
            "min": 0,
            "max": 40,
            "step": 1,
            "unit": "قارورة"
          }
        },
        {
          "key": "mix-home-people",
          "variant": "how-many",
          "difficulty": "medium",
          "brief": "Kate tells Kevin there are 15 people in the house the night before the trip. (sources in content-sources/movies/movies-mix/mix-numbers.json). Text question, no picture.",
          "subject": [
            "Home Alone"
          ],
          "readings": [
            {
              "source": "Fandom",
              "url": "https://homealone.fandom.com/wiki/Home_Alone",
              "quote": "they had fifteen people trying to make an international flight."
            },
            {
              "source": "Wikiquote",
              "url": "https://en.wikiquote.org/wiki/Home_Alone",
              "quote": "There are 15 people in this house. You're the only one who has to make trouble."
            }
          ],
          "prompt": "في «Home Alone»، كم شخص كان بالبيت ليلة السفر على كلام الأم؟",
          "correctValue": 15,
          "slider": {
            "min": 0,
            "max": 40,
            "step": 1,
            "unit": "شخص"
          }
        },
        {
          "key": "mix-dune-crew",
          "variant": "how-many",
          "difficulty": "hard",
          "brief": "The harvester that Leto rescues from the worm carries a crew of 21. (sources in content-sources/movies/movies-mix/mix-numbers.json). Text question, no picture.",
          "subject": [
            "Dune"
          ],
          "readings": [
            {
              "source": "Fandom",
              "url": "https://dune.fandom.com/wiki/Dune_(2021_film)",
              "quote": "Leto orders that the crew of 21 aboard be evacuated by transferring to Leto's small squadron of ornithopters."
            },
            {
              "source": "imsdb.com",
              "url": "https://imsdb.com/scripts/Dune-Part-One.html",
              "quote": "How many men on that crawler? KYNES Crew of twenty-one."
            }
          ],
          "prompt": "في «Dune»، الدودة قربت من الحصّادة والدوق يبي ينقذ طاقمها. كم واحد كانوا؟",
          "correctValue": 21,
          "slider": {
            "min": 0,
            "max": 40,
            "step": 1,
            "unit": "شخص"
          }
        },
        {
          "key": "mix-jaws-length",
          "variant": "how-many",
          "difficulty": "medium",
          "brief": "Seeing the shark beside the boat, Quint estimates it at 25 feet. (sources in content-sources/movies/movies-mix/mix-numbers.json). Text question, no picture.",
          "subject": [
            "Jaws"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Jaws_(film)",
              "quote": "Quint, estimating it is 25 feet (7.6 m) long and weighs 3 tonnes"
            },
            {
              "source": "filmsite.org",
              "url": "https://www.filmsite.org/jaws3.html",
              "quote": "Quint estimates it is 25 feet long: \"Three tons of him.\""
            }
          ],
          "prompt": "في «Jaws»، كم قدم قدّر الصياد كوينت طول القرش أول ما طلع جنب القارب؟",
          "correctValue": 25,
          "slider": {
            "min": 0,
            "max": 40,
            "step": 1,
            "unit": "قدم"
          }
        },
        {
          "key": "mix-shawshank-letters",
          "variant": "how-old-long",
          "difficulty": "medium",
          "brief": "Andy writes to the state for six years before the library gets its first books and money. (sources in content-sources/movies/movies-mix/mix-numbers.json). Text question, no picture.",
          "subject": [
            "The Shawshank Redemption"
          ],
          "readings": [
            {
              "source": "filmsite.org",
              "url": "https://www.filmsite.org/shaw2.html",
              "quote": "after six years of request letters, boxes of books (\"a charitable donation\") are delivered"
            },
            {
              "source": "imsdb.com",
              "url": "https://imsdb.com/scripts/Shawshank-Redemption,-The.html",
              "quote": "ANDY Only took six years. (beat) From now on, I send two letters a week instead of one."
            }
          ],
          "prompt": "في «The Shawshank Redemption»، كم سنة ظل آندي يرسل خطابات لين جته كتب المكتبة؟",
          "correctValue": 6,
          "slider": {
            "min": 0,
            "max": 90,
            "step": 1,
            "unit": "سنة"
          }
        },
        {
          "key": "mix-interstellar-ship",
          "variant": "how-old-long",
          "difficulty": "medium",
          "brief": "The trip down to the water planet costs the crew 23 years on the ship above. (sources in content-sources/movies/movies-mix/mix-numbers.json). Text question, no picture.",
          "subject": [
            "Interstellar"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Interstellar_(film)",
              "quote": "By the time they leave the planet, Cooper and Brand discover that 23 years have elapsed on the Endurance."
            },
            {
              "source": "Fandom",
              "url": "https://interstellarfilm.fandom.com/wiki/TARS",
              "quote": "TARS spent 23 years maintaining the Endurance along with Romilly."
            }
          ],
          "prompt": "في «Interstellar»، نزلوا كوكب الموج فترة قصيرة. كم سنة مرت على زميلهم بالمركبة؟",
          "correctValue": 23,
          "slider": {
            "min": 0,
            "max": 90,
            "step": 1,
            "unit": "سنة"
          }
        },
        {
          "key": "mix-truman-years",
          "variant": "how-old-long",
          "difficulty": "medium",
          "brief": "The show about Truman has been running for about 30 years. (sources in content-sources/movies/movies-mix/mix-numbers.json). Text question, no picture.",
          "subject": [
            "The Truman Show"
          ],
          "readings": [
            {
              "source": "Fandom",
              "url": "https://hero.fandom.com/wiki/Truman_Burbank",
              "quote": "After 30 years of the show's success, Truman started to experience clues about the nature of his reality"
            },
            {
              "source": "filmsite.org",
              "url": "https://www.filmsite.org/trumanshow.html",
              "quote": "filmed for his entire life 24 hours a day without his knowledge over a period of 30 years"
            }
          ],
          "prompt": "في «The Truman Show»، كم سنة لهم يصورون ترومان بدون ما يدري؟",
          "correctValue": 30,
          "slider": {
            "min": 0,
            "max": 90,
            "step": 1,
            "unit": "سنة"
          }
        },
        {
          "key": "mix-shawshank-brooks",
          "variant": "how-old-long",
          "difficulty": "medium",
          "brief": "Brooks, the old librarian, has been inside for fifty years when he is released. (sources in content-sources/movies/movies-mix/mix-numbers.json). Text question, no picture.",
          "subject": [
            "The Shawshank Redemption"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/The_Shawshank_Redemption",
              "quote": "Brooks is paroled in 1954 after serving 50 years, but cannot adjust to the outside world"
            },
            {
              "source": "filmsite.org",
              "url": "https://www.filmsite.org/shaw2.html",
              "quote": "The man's been in here fifty years, Heywood, fifty years. This is all he knows."
            }
          ],
          "prompt": "في «The Shawshank Redemption»، كم سنة لأمين المكتبة العجوز بروكس بالسجن على كلام ريد؟",
          "correctValue": 50,
          "slider": {
            "min": 0,
            "max": 90,
            "step": 1,
            "unit": "سنة"
          }
        },
        {
          "key": "mix-titanic-years",
          "variant": "how-old-long",
          "difficulty": "easy",
          "brief": "Old Rose tells her story 84 years after the sinking. (sources in content-sources/movies/movies-mix/mix-numbers.json). Text question, no picture.",
          "subject": [
            "Titanic"
          ],
          "readings": [
            {
              "source": "Wikiquote",
              "url": "https://en.wikiquote.org/wiki/Titanic_(1997_film)",
              "quote": "It's been 84 years, and I can still smell the fresh paint."
            },
            {
              "source": "Fandom",
              "url": "https://jamescameronstitanic.fandom.com/wiki/Rose_DeWitt_Bukater",
              "quote": "In 1996, 84 years after the sinking, treasure hunters led by the famed Brock Lovett are searching for a rare diamond called the Heart of the Ocean"
            }
          ],
          "prompt": "في «Titanic»، كم سنة مرت على الغرق لما روز العجوز حكت القصة؟",
          "correctValue": 84,
          "slider": {
            "min": 0,
            "max": 90,
            "step": 1,
            "unit": "سنة"
          }
        },
        {
          "key": "mix-wwz-turn",
          "variant": "how-days-hours",
          "difficulty": "medium",
          "brief": "Gerry counts twelve seconds from the bite until the man turns. (sources in content-sources/movies/movies-mix/mix-numbers.json). Text question, no picture.",
          "subject": [
            "World War Z"
          ],
          "readings": [
            {
              "source": "WhatCulture",
              "url": "https://whatculture.com/film/8-smartest-decisions-in-zombie-movie-history?page=4",
              "quote": "Gerry immediately runs to the edge of the building as he counts to 12. Why 12? That's because it takes 12 seconds for somebody to become infected"
            },
            {
              "source": "Fandom",
              "url": "https://jhmovie.fandom.com/wiki/World_War_Z_(film)",
              "quote": "Gerry discovers it takes 12 seconds for an infection to complete."
            }
          ],
          "prompt": "في «World War Z»، جيري عدّ بأول الفيلم كم ياخذ المعضوض لين يتحول. كم ثانية؟",
          "correctValue": 12,
          "slider": {
            "min": 0,
            "max": 160,
            "step": 1,
            "unit": "ثانية"
          }
        },
        {
          "key": "mix-martian-days",
          "variant": "how-days-hours",
          "difficulty": "hard",
          "brief": "The Ares III mission and its habitat were planned for 31 days on Mars. (sources in content-sources/movies/movies-mix/mix-numbers.json). Text question, no picture.",
          "subject": [
            "The Martian"
          ],
          "readings": [
            {
              "source": "Fandom",
              "url": "https://hero.fandom.com/wiki/Mark_Watney",
              "quote": "the crew of the Ares III manned mission to Mars is exploring the Acidalia Planitia on Martian solar day (sol) 18 of their 31-sol expedition."
            },
            {
              "source": "imsdb.com",
              "url": "https://imsdb.com/scripts/Martian,-The.html",
              "quote": "And I'm in a Hab designed to last thirty-one days."
            }
          ],
          "prompt": "في «The Martian»، كم يوم كان مخطط للمهمة على سطح المريخ قبل العاصفة؟",
          "correctValue": 31,
          "slider": {
            "min": 0,
            "max": 160,
            "step": 1,
            "unit": "يوم"
          }
        },
        {
          "key": "mix-jp-coolant",
          "variant": "how-days-hours",
          "difficulty": "hard",
          "brief": "The smuggling container keeps the embryos alive for 36 hours. (sources in content-sources/movies/movies-mix/mix-numbers.json). Text question, no picture.",
          "subject": [
            "Jurassic Park"
          ],
          "readings": [
            {
              "source": "Wikiquote",
              "url": "https://en.wikiquote.org/wiki/Jurassic_Park_(film)",
              "quote": "There's enough coolant inside for thirty-six hours."
            },
            {
              "source": "filmsite.org",
              "url": "https://www.filmsite.org/jurassicpark.html",
              "quote": "he was to deliver the embryos within 36 hours"
            }
          ],
          "prompt": "في «Jurassic Park»، كم ساعة تقدر حافظة نيدري تبرّد الأجنة المسروقة؟",
          "correctValue": 36,
          "slider": {
            "min": 0,
            "max": 160,
            "step": 1,
            "unit": "ساعة"
          }
        },
        {
          "key": "mix-quiet-day",
          "variant": "how-days-hours",
          "difficulty": "hard",
          "brief": "The film opens on Day 89, with the family searching a silent shop. (sources in content-sources/movies/movies-mix/mix-numbers.json). Text question, no picture.",
          "subject": [
            "A Quiet Place"
          ],
          "readings": [
            {
              "source": "Fandom",
              "url": "https://aquietplace.fandom.com/wiki/A_Quiet_Place",
              "quote": "Day 89[] Most of Earth's human population has been wiped out by sightless extraterrestrial creatures with hypersensitive hearing"
            },
            {
              "source": "whatsafterthemovie.com",
              "url": "https://www.whatsafterthemovie.com/summary/a-quiet-place",
              "quote": "Amid the chilling remnants of a ghost town, Day 89 unfurls with a somber tale of survival. A family, discreetly padding barefoot through an abandoned store"
            }
          ],
          "prompt": "في «A Quiet Place»، أول مشهد بالبقالة المهجورة كان باليوم كم من الكارثة؟",
          "correctValue": 89,
          "slider": {
            "min": 0,
            "max": 160,
            "step": 1,
            "unit": "يوم"
          }
        },
        {
          "key": "mix-taken-window",
          "variant": "how-days-hours",
          "difficulty": "medium",
          "brief": "Bryan is told that he has 96 hours to find his daughter before she is gone for good. (sources in content-sources/movies/movies-mix/mix-numbers.json). Text question, no picture.",
          "subject": [
            "Taken"
          ],
          "readings": [
            {
              "source": "Wikiquote",
              "url": "https://en.wikiquote.org/wiki/Taken_(film)",
              "quote": "our analyst says you have a 96-hour window from the time she was grabbed."
            },
            {
              "source": "Fandom",
              "url": "https://taken.fandom.com/wiki/Taken",
              "quote": "Kim must be found within 96 hours or she will be lost forever."
            }
          ],
          "prompt": "في «Taken»، كم ساعة قالوا لبراين إن قدامه عشان يلقى بنته؟",
          "correctValue": 96,
          "slider": {
            "min": 0,
            "max": 160,
            "step": 1,
            "unit": "ساعة"
          }
        },
        {
          "key": "mix-gladiator-games",
          "variant": "how-days-hours",
          "difficulty": "medium",
          "brief": "Commodus orders 150 days of games in Rome in honour of his father. (sources in content-sources/movies/movies-mix/mix-numbers.json). Text question, no picture.",
          "subject": [
            "Gladiator"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Gladiator_(2000_film)",
              "quote": "Commodus organizes 150 days of gladiatorial games to commemorate his father and win the approval of the Roman public."
            },
            {
              "source": "Wikiquote",
              "url": "https://en.wikiquote.org/wiki/Gladiator_(2000_film)",
              "quote": "Games. One hundred and fifty days of games."
            }
          ],
          "prompt": "في «Gladiator»، كم يوم ألعاب أمر فيها الإمبراطور الجديد كومودوس بروما؟",
          "correctValue": 150,
          "slider": {
            "min": 0,
            "max": 160,
            "step": 1,
            "unit": "يوم"
          }
        },
        {
          "key": "mix-titanic-reward",
          "variant": "how-far-much",
          "difficulty": "medium",
          "brief": "Cal first thinks twenty dollars is enough to thank Jack for saving Rose. (sources in content-sources/movies/movies-mix/mix-numbers.json). Text question, no picture.",
          "subject": [
            "Titanic"
          ],
          "readings": [
            {
              "source": "Fandom",
              "url": "https://jamescameronstitanic.fandom.com/wiki/Rose_DeWitt_Bukater",
              "quote": "Cal originally wanted to pay Jack $20 ($550 today) for rescuing Rose"
            },
            {
              "source": "imsdb.com",
              "url": "https://imsdb.com/scripts/Titanic.html",
              "quote": "perhaps a little something for the boy? CAL Oh, right. Mr. Lovejoy. A twenty should do it."
            }
          ],
          "prompt": "في «Titanic»، كم دولار كان كال بيعطي جاك أول شي لأنه أنقذ روز؟",
          "correctValue": 20,
          "slider": {
            "min": 0,
            "max": 100,
            "step": 1,
            "unit": "دولار"
          }
        },
        {
          "key": "mix-titanic-diamond",
          "variant": "how-far-much",
          "difficulty": "hard",
          "brief": "The blue diamond that Cal gives Rose is 56 carats. (sources in content-sources/movies/movies-mix/mix-numbers.json). Text question, no picture.",
          "subject": [
            "Titanic"
          ],
          "readings": [
            {
              "source": "filmsite.org",
              "url": "https://www.filmsite.org/titanic.html",
              "quote": "a safebox with a drawing of a woman wearing a 56-carat blue diamond necklace."
            },
            {
              "source": "imsdb.com",
              "url": "https://imsdb.com/scripts/Titanic.html",
              "quote": "Yes it is. 56 carats. He takes the necklace and during the following places it around her throat."
            }
          ],
          "prompt": "في «Titanic»، كم قيراط كانت الألماسة الزرقاء اللي أهداها كال لروز؟",
          "correctValue": 56,
          "slider": {
            "min": 0,
            "max": 100,
            "step": 1,
            "unit": "قيراط"
          }
        },
        {
          "key": "mix-gump-iq",
          "variant": "how-far-much",
          "difficulty": "medium",
          "brief": "The school principal says Forrest's IQ is 75. (sources in content-sources/movies/movies-mix/mix-numbers.json). Text question, no picture.",
          "subject": [
            "Forrest Gump"
          ],
          "readings": [
            {
              "source": "Fandom",
              "url": "https://hero.fandom.com/wiki/Forrest_Gump",
              "quote": "He also had a relatively low IQ of 75, which nearly prevented him from being accepted into public school"
            },
            {
              "source": "filmsite.org",
              "url": "https://www.filmsite.org/forrestgump.html",
              "quote": "he was diagnosed with an IQ of 75"
            }
          ],
          "prompt": "في «Forrest Gump»، كم كانت درجة ذكاء فورست يوم أمه سجلته بالمدرسة؟",
          "correctValue": 75,
          "slider": {
            "min": 0,
            "max": 100,
            "step": 1,
            "unit": "درجة"
          }
        },
        {
          "key": "mix-interstellar-honesty",
          "variant": "how-far-much",
          "difficulty": "medium",
          "brief": "TARS tells Cooper that its honesty setting is ninety percent. (sources in content-sources/movies/movies-mix/mix-numbers.json). Text question, no picture.",
          "subject": [
            "Interstellar"
          ],
          "readings": [
            {
              "source": "Wikiquote",
              "url": "https://en.wikiquote.org/wiki/Interstellar_(film)",
              "quote": "Hey TARS, what’s your honesty Parameter? TARS: Ninety percent. Cooper: Ninety percent?"
            },
            {
              "source": "Fandom",
              "url": "https://interstellarfilm.fandom.com/wiki/TARS",
              "quote": "In the original script, TARS had a more human-like appearance, but essentially the same personality and lines and is still 90% honest."
            }
          ],
          "prompt": "في «Interstellar»، كوبر سأل الروبوت تارس أول مرة عن نسبة صراحته. كم بالمية قال؟",
          "correctValue": 90,
          "slider": {
            "min": 0,
            "max": 100,
            "step": 1,
            "unit": "%"
          }
        }
      ]
    },
    {
      "familyKey": "who-said",
      "name": "مين قالها؟",
      "description": "جملة مشهورة من فيلم، واللاعب يختار الشخصية اللي قالتها. الاختيارات من نفس الفيلم أو من أفلام تشبهه. السؤال وجوابه من bank بالحرف (content-sources/movies/movies-mix/who-said.json).",
      "playerSolve": "اسمع الجملة بصوت صاحبها.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "MEDIUM",
      "mechanicFit": {
        "laqatha": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "closest": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "status": "active",
      "variants": [
        {
          "key": "who-said",
          "name": "مين قالها؟",
          "brief": "Which character said a line everybody repeats.",
          "evidenceType": "none",
          "capacity": 18
        }
      ],
      "capacity": 18,
      "bank": [
        {
          "key": "mix-said-hasta-la-vista",
          "variant": "who-said",
          "difficulty": "easy",
          "brief": "The Terminator قال «Hasta la vista, baby» في «Terminator 2».",
          "subject": [
            "The Terminator",
            "المدمر"
          ],
          "prompt": "مين قال «Hasta la vista, baby»؟",
          "options": [
            "The Terminator",
            "RoboCop",
            "Rambo",
            "Predator"
          ],
          "reasons": [
            "روبوت أكشن من نفس الجيل",
            "بطل أكشن من نفس الجيل",
            "خصم Arnold في فيلم ثاني"
          ],
          "readings": [
            {
              "source": "Wikiquote",
              "url": "https://en.wikiquote.org/wiki/Terminator_2:_Judgment_Day",
              "quote": "And if you want to shine them on, it's \"Hasta la vista, baby\". Terminator: Hasta la vista, baby?"
            }
          ]
        },
        {
          "key": "mix-said-there-is-no-try",
          "variant": "who-said",
          "difficulty": "medium",
          "brief": "Yoda قال «Do or do not. There is no try» في «The Empire Strikes Back».",
          "subject": [
            "Yoda",
            "يودا"
          ],
          "prompt": "مين قال «Do or do not. There is no try»؟",
          "options": [
            "Yoda",
            "Obi-Wan Kenobi",
            "Darth Vader",
            "Qui-Gon Jinn"
          ],
          "reasons": [
            "حكيم ومعلم Luke الأول",
            "كلامه جاد ومختصر",
            "معلم Jedi حكيم"
          ],
          "readings": [
            {
              "source": "Wikiquote",
              "url": "https://en.wikiquote.org/wiki/The_Empire_Strikes_Back",
              "quote": "Yoda: No! Try not. Do... or do not. There is no try."
            }
          ]
        },
        {
          "key": "mix-said-thirsty-for-more",
          "variant": "who-said",
          "difficulty": "medium",
          "brief": "Kevin McCallister قال «Are you thirsty for more» في «Home Alone».",
          "subject": [
            "Kevin McCallister",
            "كيفن"
          ],
          "prompt": "مين قال «Are you thirsty for more»؟",
          "options": [
            "Kevin McCallister",
            "Harry",
            "Marv",
            "Buzz McCallister"
          ],
          "reasons": [
            "الحرامي في نفس المشهد",
            "الحرامي الثاني في نفس المشهد",
            "أخوه المستفز"
          ],
          "readings": [
            {
              "source": "Wikiquote",
              "url": "https://en.wikiquote.org/wiki/Home_Alone",
              "quote": "Come and get me! [they slip on the toy cars] You guys give up, or are you thirsty for more?"
            }
          ]
        },
        {
          "key": "mix-said-fight-club-rule",
          "variant": "who-said",
          "difficulty": "medium",
          "brief": "Tyler Durden قال «You do not talk about Fight Club» في «Fight Club».",
          "subject": [
            "Tyler Durden"
          ],
          "prompt": "مين قال «You do not talk about Fight Club»؟",
          "options": [
            "Tyler Durden",
            "John Wick",
            "Jordan Belfort",
            "Tony Montana"
          ],
          "reasons": [
            "نادي سري وضرب يشبهان عالمه",
            "زعيم يخطب في جماعته",
            "شخصية قوية وكلامها مشهور"
          ],
          "readings": [
            {
              "source": "Wikiquote",
              "url": "https://en.wikiquote.org/wiki/Fight_Club_(film)",
              "quote": "The first rule of Fight Club is:You do not talk about Fight Club."
            }
          ]
        },
        {
          "key": "mix-said-know-kung-fu",
          "variant": "who-said",
          "difficulty": "easy",
          "brief": "Neo قال «I know kung fu» في «The Matrix».",
          "subject": [
            "Neo",
            "نيو"
          ],
          "prompt": "مين قال «I know kung fu»؟",
          "options": [
            "Neo",
            "Morpheus",
            "Mr. Miyagi",
            "John Wick"
          ],
          "reasons": [
            "كان واقف قدامه بالمشهد",
            "معلم قتال مشهور",
            "نفس الممثل وفيلم ثاني"
          ],
          "readings": [
            {
              "source": "Wikiquote",
              "url": "https://en.wikiquote.org/wiki/The_Matrix_(film)",
              "quote": "Neo: [To Morpheus leaning over him] I know Kung Fu. Morpheus: Show me."
            }
          ]
        },
        {
          "key": "mix-said-goodbye-mr-anderson",
          "variant": "who-said",
          "difficulty": "medium",
          "brief": "Agent Smith قال «Goodbye, Mr. Anderson» في «The Matrix».",
          "subject": [
            "Agent Smith",
            "العميل سميث"
          ],
          "prompt": "مين قال «Goodbye, Mr. Anderson»؟",
          "options": [
            "Agent Smith",
            "Morpheus",
            "Cypher",
            "The Architect"
          ],
          "reasons": [
            "يعرف الاسم الحقيقي لـNeo",
            "خان المجموعة",
            "كلامه رسمي وبارد"
          ],
          "readings": [
            {
              "source": "Wikiquote",
              "url": "https://en.wikiquote.org/wiki/The_Matrix_(film)",
              "quote": "It is the sound of your death. Goodbye, Mr. Anderson. Neo: My name... is Neo."
            }
          ]
        },
        {
          "key": "mix-said-run-forrest",
          "variant": "who-said",
          "difficulty": "easy",
          "brief": "Jenny قال «Run, Forrest, run» في «Forrest Gump».",
          "subject": [
            "Jenny",
            "جيني"
          ],
          "prompt": "مين قال «Run, Forrest, run»؟",
          "options": [
            "Jenny",
            "Bubba",
            "Lieutenant Dan",
            "أم Forrest"
          ],
          "reasons": [
            "صاحبه في الجيش",
            "ضابطه في الجيش",
            "أقرب الناس له وهو صغير"
          ],
          "readings": [
            {
              "source": "Wikiquote",
              "url": "https://en.wikiquote.org/wiki/Forrest_Gump",
              "quote": "Jenny: [when the bullies from school were chasing him] Run, Forrest! Run!"
            }
          ]
        },
        {
          "key": "mix-said-im-flying",
          "variant": "who-said",
          "difficulty": "easy",
          "brief": "Rose قال «I'm flying, Jack» في «Titanic».",
          "subject": [
            "Rose",
            "روز"
          ],
          "prompt": "مين قال «I'm flying, Jack»؟",
          "options": [
            "Rose",
            "Molly Brown",
            "Allie",
            "Elizabeth Swann"
          ],
          "reasons": [
            "كانت صديقة Jack على السفينة",
            "بطلة The Notebook الرومانسية",
            "بطلة على سفينة وتعرف Jack ثاني"
          ],
          "readings": [
            {
              "source": "Wikiquote",
              "url": "https://en.wikiquote.org/wiki/Titanic_(1997_film)",
              "quote": "Jack: Open your eyes. Rose: I'm flying, Jack."
            }
          ]
        },
        {
          "key": "mix-said-welcome-to-jurassic-park",
          "variant": "who-said",
          "difficulty": "medium",
          "brief": "John Hammond قال «Welcome to Jurassic Park» في «Jurassic Park».",
          "subject": [
            "John Hammond",
            "جون هاموند"
          ],
          "prompt": "مين قال «Welcome to Jurassic Park»؟",
          "options": [
            "John Hammond",
            "Alan Grant",
            "Ian Malcolm",
            "Dennis Nedry"
          ],
          "reasons": [
            "عالم الديناصورات بطل الفيلم",
            "كلامه أشهر كلام بالفيلم",
            "يشتغل في الحديقة"
          ],
          "readings": [
            {
              "source": "Jurassicpark Fandom",
              "url": "https://jurassicpark.fandom.com/wiki/John_Hammond",
              "quote": "\"There it is.\"\"Welcome to Jurassic Park\" - John Hammond"
            }
          ]
        },
        {
          "key": "mix-said-bigger-boat",
          "variant": "who-said",
          "difficulty": "medium",
          "brief": "Chief Brody قال «You're gonna need a bigger boat» في «Jaws».",
          "subject": [
            "Chief Brody",
            "Martin Brody"
          ],
          "prompt": "مين قال «You're gonna need a bigger boat»؟",
          "options": [
            "Chief Brody",
            "Quint",
            "Matt Hooper",
            "Jack Sparrow"
          ],
          "reasons": [
            "الصياد صاحب القارب",
            "خبير القروش معهم",
            "قبطان مشهور"
          ],
          "readings": [
            {
              "source": "Wikiquote",
              "url": "https://en.wikiquote.org/wiki/Jaws_(film)",
              "quote": "You're gonna need a bigger boat. ~ Martin Brody"
            }
          ]
        },
        {
          "key": "mix-said-we-dont-need-roads",
          "variant": "who-said",
          "difficulty": "easy",
          "brief": "Doc Brown قال «Where we're going, we don't need roads» في «Back to the Future».",
          "subject": [
            "Doc Brown",
            "Emmett Brown"
          ],
          "prompt": "مين قال «Where we're going, we don't need roads»؟",
          "options": [
            "Doc Brown",
            "Marty McFly",
            "Dominic Toretto",
            "Han Solo"
          ],
          "reasons": [
            "راكب معه في نفس السيارة",
            "ملك السيارات",
            "يسوق مركبة طايرة"
          ],
          "readings": [
            {
              "source": "Wikiquote",
              "url": "https://en.wikiquote.org/wiki/Back_to_the_Future",
              "quote": "Doc: Roads? Where we're going, we don't need roads."
            }
          ]
        },
        {
          "key": "mix-said-autobots-roll-out",
          "variant": "who-said",
          "difficulty": "easy",
          "brief": "Optimus Prime قال «Autobots, roll out» في «Transformers».",
          "subject": [
            "Optimus Prime",
            "أوبتيموس برايم"
          ],
          "prompt": "مين قال «Autobots, roll out»؟",
          "options": [
            "Optimus Prime",
            "Bumblebee",
            "Megatron",
            "Ironhide"
          ],
          "reasons": [
            "أشهر واحد من Autobots",
            "قائد بس للطرف الثاني",
            "من Autobots ومقاتل قوي"
          ],
          "readings": [
            {
              "source": "Wikiquote",
              "url": "https://en.wikiquote.org/wiki/Transformers_(film)",
              "quote": "It's been an honor serving with you all. Autobots, roll out!"
            }
          ]
        },
        {
          "key": "mix-said-youre-my-only-hope",
          "variant": "who-said",
          "difficulty": "easy",
          "brief": "Princess Leia قال «Help me, Obi-Wan Kenobi» في «Star Wars».",
          "subject": [
            "Princess Leia",
            "ليا"
          ],
          "prompt": "مين قال «Help me, Obi-Wan Kenobi»؟",
          "options": [
            "Princess Leia",
            "Luke Skywalker",
            "Padmé Amidala",
            "Han Solo"
          ],
          "reasons": [
            "كان يتعلم عند Obi-Wan",
            "تعرف Obi-Wan من زمان",
            "كان معهم في نفس الفيلم"
          ],
          "readings": [
            {
              "source": "Wikiquote",
              "url": "https://en.wikiquote.org/wiki/Star_Wars_(film)",
              "quote": "This is our most desperate hour. Help me, Obi-Wan Kenobi. You're my only hope."
            }
          ]
        },
        {
          "key": "mix-said-thinkin-im-back",
          "variant": "who-said",
          "difficulty": "easy",
          "brief": "John Wick قال «Yeah, I'm thinkin' I'm back» في «John Wick».",
          "subject": [
            "John Wick",
            "جون ويك"
          ],
          "prompt": "مين قال «Yeah, I'm thinkin' I'm back»؟",
          "options": [
            "John Wick",
            "Ethan Hunt",
            "Rocky Balboa",
            "Jason Bourne"
          ],
          "reasons": [
            "بطل أكشن يرجع كل مرة",
            "رجع للحلبة أكثر من مرة",
            "قاتل محترف انسحب ورجع"
          ],
          "readings": [
            {
              "source": "Johnwick Fandom",
              "url": "https://johnwick.fandom.com/wiki/John_Wick",
              "quote": "And I haven't really had an answer. But now, yeah, I'm thinkin' I'm back!"
            }
          ]
        },
        {
          "key": "mix-said-good-night",
          "variant": "who-said",
          "difficulty": "medium",
          "brief": "Truman Burbank قال «Good afternoon, good evening, and good night» في «The Truman Show».",
          "subject": [
            "Truman Burbank",
            "ترومان"
          ],
          "prompt": "مين قال «Good afternoon, good evening, and good night»؟",
          "options": [
            "Truman Burbank",
            "Forrest Gump",
            "The Mask",
            "Willy Wonka"
          ],
          "reasons": [
            "طيب ويسلم على الكل",
            "نفس الممثل Jim Carrey",
            "مبتسم ويرحب بضيوفه"
          ],
          "readings": [
            {
              "source": "Wikiquote",
              "url": "https://en.wikiquote.org/wiki/The_Truman_Show",
              "quote": "Good morning, and in case I don't see ya: Good afternoon, good evening, and good night!"
            }
          ]
        },
        {
          "key": "mix-said-play-a-game",
          "variant": "who-said",
          "difficulty": "easy",
          "brief": "Jigsaw قال «I want to play a game» في «Saw».",
          "subject": [
            "Jigsaw",
            "جيغسو"
          ],
          "prompt": "مين قال «I want to play a game»؟",
          "options": [
            "Jigsaw",
            "Pennywise",
            "Ghostface",
            "The Joker"
          ],
          "reasons": [
            "يلعب بضحاياه ويضحك",
            "يسأل ضحاياه بالتلفون",
            "يحب الألعاب والاختبارات"
          ],
          "readings": [
            {
              "source": "Wikiquote",
              "url": "https://en.wikiquote.org/wiki/Saw_(film)",
              "quote": "I'm sick of it all! Game over! I want to play a game."
            }
          ]
        },
        {
          "key": "mix-said-captain-now",
          "variant": "who-said",
          "difficulty": "easy",
          "brief": "القرصان Muse قال «I'm the captain now» في «Captain Phillips».",
          "subject": [
            "القرصان Muse",
            "Abduwali Muse"
          ],
          "prompt": "مين قال «I'm the captain now»؟",
          "options": [
            "القرصان Muse",
            "Jack Sparrow",
            "Captain Phillips",
            "Davy Jones"
          ],
          "reasons": [
            "أشهر قرصان بالأفلام",
            "هو الكابتن الأصلي للسفينة",
            "قبطان مرعب"
          ],
          "readings": [
            {
              "source": "Wikiquote",
              "url": "https://en.wikiquote.org/wiki/Captain_Phillips_(film)",
              "quote": "Muse: Look at me. Capt. Phillips: Sure. Muse: I'm the captain now."
            }
          ]
        },
        {
          "key": "mix-said-if-he-dies",
          "variant": "who-said",
          "difficulty": "medium",
          "brief": "Ivan Drago قال «If he dies, he dies» في «Rocky IV».",
          "subject": [
            "Ivan Drago",
            "إيفان دراغو"
          ],
          "prompt": "مين قال «If he dies, he dies»؟",
          "options": [
            "Ivan Drago",
            "Apollo Creed",
            "Clubber Lang",
            "John Wick"
          ],
          "reasons": [
            "كان طرف في نفس النزال",
            "خصم Rocky الشرس قبله",
            "قاتل بارد وقليل كلام"
          ],
          "readings": [
            {
              "source": "Wikiquote",
              "url": "https://en.wikiquote.org/wiki/Rocky_IV",
              "quote": "[coldly interviewed about possibly having killed Apollo Creed during their fight] If he dies, he dies."
            },
            {
              "source": "Rocky Fandom",
              "url": "https://rocky.fandom.com/wiki/Ivan_Drago",
              "quote": "as shown when he comments on Apollo Creed's death: \"If he dies, he dies\""
            }
          ]
        }
      ]
    },
    {
      "familyKey": "which-part",
      "name": "في أي جزء؟",
      "description": "شي صار في سلسلة أفلام مشهورة، واللاعب يختار الجزء. ما ينكشف فيها حرق نهاية. السؤال وجوابه من bank بالحرف (content-sources/movies/movies-mix/which-part.json).",
      "playerSolve": "رتّب الأجزاء في راسك، وشوف المشهد وين يركب.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "MEDIUM",
      "mechanicFit": {
        "laqatha": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "closest": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "status": "active",
      "variants": [
        {
          "key": "which-film",
          "name": "أي فيلم؟",
          "brief": "Which film of a series a remembered moment is in, by its title.",
          "evidenceType": "none",
          "capacity": 10
        },
        {
          "key": "part-number",
          "name": "أي جزء؟",
          "brief": "Which part of a series a remembered moment is in, by its number.",
          "evidenceType": "none",
          "capacity": 4
        }
      ],
      "capacity": 14,
      "bank": [
        {
          "key": "mix-part-burj-khalifa",
          "variant": "which-film",
          "difficulty": "medium",
          "brief": "Tom Cruise تسلق برج خليفة في «Mission: Impossible – Ghost Protocol».",
          "subject": [
            "Tom Cruise",
            "برج خليفة",
            "Ghost Protocol"
          ],
          "prompt": "في أي فيلم تسلّق Tom Cruise برج خليفة؟",
          "options": [
            "Ghost Protocol",
            "Fallout",
            "Rogue Nation",
            "Dead Reckoning"
          ],
          "reasons": [
            "فيه قفزات خطيرة من مباني",
            "فيه تعلّق خطير برا الطيارة",
            "مرّ على الإمارات"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Mission:_Impossible_%E2%80%93_Ghost_Protocol",
              "quote": "Tom Cruise scaling the world's tallest building, the Burj Khalifa in Dubai"
            }
          ]
        },
        {
          "key": "mix-part-plane-hang",
          "variant": "which-film",
          "difficulty": "hard",
          "brief": "Tom Cruise تعلّق برا طيارة وهي تطير في «Mission: Impossible – Rogue Nation».",
          "subject": [
            "Tom Cruise",
            "Rogue Nation"
          ],
          "prompt": "في أي فيلم تعلّق Tom Cruise برا طيارة شحن؟",
          "options": [
            "Rogue Nation",
            "Ghost Protocol",
            "Fallout",
            "Dead Reckoning"
          ],
          "reasons": [
            "فيه تعلّق على برج خليفة",
            "فيه مطاردة هليكوبتر",
            "فيه قفزة دراجة من جبل"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Mission:_Impossible_%E2%80%93_Rogue_Nation",
              "quote": "Ethan Hunt climbing and hanging on the outside of a flying Airbus A400M Atlas"
            }
          ]
        },
        {
          "key": "mix-part-abu-dhabi",
          "variant": "which-film",
          "difficulty": "easy",
          "brief": "أبطال Fast & Furious راحوا أبراج الاتحاد في أبوظبي في «Furious 7».",
          "subject": [
            "Fast & Furious",
            "أبراج الاتحاد",
            "Furious 7"
          ],
          "prompt": "أي فيلم «Fast & Furious» راحوا فيه أبوظبي؟",
          "options": [
            "Furious 7",
            "Fast Five",
            "F9",
            "Fast & Furious 6"
          ],
          "reasons": [
            "فيه سرقة كبيرة ومدينة مشهورة",
            "فيه مشاهد مجنونة وسفر كثير",
            "الفيلم اللي قبله على طول"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Furious_7",
              "quote": "where they rescue Ramsey and leave for the Etihad Towers in Abu Dhabi"
            }
          ]
        },
        {
          "key": "mix-part-car-in-space",
          "variant": "which-film",
          "difficulty": "easy",
          "brief": "سيارة Tej و Roman وصلت الفضاء في «F9».",
          "subject": [
            "Tej و Roman",
            "F9"
          ],
          "prompt": "أي فيلم «Fast & Furious» طلعت سيارتهم فيه الفضاء؟",
          "options": [
            "F9",
            "Fast X",
            "Furious 7",
            "The Fate of the Furious"
          ],
          "reasons": [
            "أحدث واحد وأكثرها مبالغة",
            "فيه سيارات تنزل من طيارة",
            "فيه سيارات ضد غواصة"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/F9_(film)",
              "quote": "Tej and Roman enter orbit and destroy the satellite using the rocket car"
            }
          ]
        },
        {
          "key": "mix-part-ivan-drago",
          "variant": "which-film",
          "difficulty": "easy",
          "brief": "Ivan Drago هو خصم Rocky في «Rocky IV».",
          "subject": [
            "Ivan Drago",
            "إيفان دراغو"
          ],
          "prompt": "في أي فيلم لاكم Rocky الروسي Ivan Drago؟",
          "options": [
            "Rocky IV",
            "Rocky II",
            "Rocky III",
            "Rocky V"
          ],
          "reasons": [
            "كان خصمه Apollo Creed",
            "كان خصمه Clubber Lang",
            "الفيلم اللي بعده على طول"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Rocky_IV",
              "quote": "Rocky Balboa (Stallone) confronts Ivan Drago (Lundgren), a Soviet boxer"
            }
          ]
        },
        {
          "key": "mix-part-han-frozen",
          "variant": "which-film",
          "difficulty": "medium",
          "brief": "Han Solo تجمّد في «The Empire Strikes Back».",
          "subject": [
            "Han Solo",
            "هان سولو"
          ],
          "prompt": "في أي فيلم «Star Wars» تجمّد Han Solo؟",
          "options": [
            "The Empire Strikes Back",
            "Return of the Jedi",
            "A New Hope",
            "Revenge of the Sith"
          ],
          "reasons": [
            "يبدأ وهو مجمّد من قبل",
            "أول فيلم يطلع فيه Han",
            "فيلم Darth Vader الشهير"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/The_Empire_Strikes_Back",
              "quote": "Leia confesses her love for Han before Vader freezes him in carbonite"
            }
          ]
        },
        {
          "key": "mix-part-darth-maul",
          "variant": "which-film",
          "difficulty": "medium",
          "brief": "Darth Maul هو الشرير في «The Phantom Menace».",
          "subject": [
            "Darth Maul",
            "دارث مول"
          ],
          "prompt": "في أي فيلم «Star Wars» كان الشرير Darth Maul؟",
          "options": [
            "The Phantom Menace",
            "Attack of the Clones",
            "Revenge of the Sith",
            "The Force Awakens"
          ],
          "reasons": [
            "الفيلم اللي بعده على طول",
            "فيه أشهر مبارزات السلسلة",
            "فيه شرير ثاني بسيف غريب"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Star_Wars:_Episode_I_%E2%80%93_The_Phantom_Menace",
              "quote": "Darth Maul infiltrates the Theed Palace and engages Qui-Gon and Obi-Wan in a lightsaber duel"
            }
          ]
        },
        {
          "key": "mix-part-trex-san-diego",
          "variant": "which-film",
          "difficulty": "medium",
          "brief": "الـT. rex وصل مدينة San Diego في «The Lost World: Jurassic Park».",
          "subject": [
            "T. rex",
            "The Lost World"
          ],
          "prompt": "في أي فيلم وصل الـT. rex مدينة San Diego؟",
          "options": [
            "The Lost World",
            "Jurassic Park III",
            "Jurassic World",
            "Fallen Kingdom"
          ],
          "reasons": [
            "الفيلم اللي بعده على طول",
            "فيه ديناصورات تهرب على الناس",
            "فيه ديناصورات تطلع من الجزيرة"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/The_Lost_World:_Jurassic_Park",
              "quote": "the ship carrying the male Tyrannosaurus suddenly crashes into the docks"
            }
          ]
        },
        {
          "key": "mix-part-wick-stairs",
          "variant": "which-film",
          "difficulty": "medium",
          "brief": "John Wick قاتل على درج باريس الطويل في الجزء 4.",
          "subject": [
            "John Wick",
            "Chapter 4"
          ],
          "prompt": "في أي جزء قاتل John Wick على درج باريس؟",
          "options": [
            "الجزء 4",
            "الجزء 1",
            "الجزء 2",
            "الجزء 3"
          ],
          "reasons": [
            "بداية القصة كلها بنيويورك",
            "راح فيه لمدينة أوروبية ثانية",
            "فيه قتال وسفر برا أمريكا"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/John_Wick:_Chapter_4",
              "quote": "Fight on the 222 steps leading up to the Sacré-Cœur Basilica in Paris"
            }
          ]
        },
        {
          "key": "mix-part-t1000",
          "variant": "which-film",
          "difficulty": "easy",
          "brief": "T-1000 أول ظهور له في الجزء 2 من Terminator.",
          "subject": [
            "T-1000",
            "تي 1000"
          ],
          "prompt": "بأي جزء من «Terminator» ظهر T-1000 أول مرة؟",
          "options": [
            "الجزء 2",
            "الجزء 1",
            "الجزء 3",
            "الجزء 4"
          ],
          "reasons": [
            "فيه Terminator شرير بس مو سائل",
            "فيه روبوت متطور ثاني",
            "فيه روبوتات كثيرة"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Terminator_2:_Judgment_Day",
              "quote": "Skynet sends the T-1000—an advanced, shape-shifting prototype Terminator made of virtually indestructible li"
            }
          ]
        },
        {
          "key": "mix-part-tokyo-drift",
          "variant": "part-number",
          "difficulty": "easy",
          "brief": "«Tokyo Drift» هو الجزء 3 من Fast & Furious.",
          "subject": [
            "Tokyo Drift",
            "طوكيو دريفت"
          ],
          "prompt": "«Tokyo Drift» الجزء الكم من «Fast & Furious»؟",
          "options": [
            "الجزء 3",
            "الجزء 2",
            "الجزء 4",
            "الجزء 5"
          ],
          "reasons": [
            "نزل قبله بسنوات قليلة",
            "رجع فيه Dom وصار بعده",
            "فيه Han اللي ظهر في Tokyo Drift"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/The_Fast_and_the_Furious:_Tokyo_Drift",
              "quote": "2 Fast 2 Furious (2003), and the third installment in the Fast & Furious franchise"
            }
          ]
        },
        {
          "key": "mix-part-fallout",
          "variant": "part-number",
          "difficulty": "hard",
          "brief": "«Fallout» هو الجزء 6 من Mission: Impossible.",
          "subject": [
            "Fallout",
            "Mission: Impossible – Fallout"
          ],
          "prompt": "«Fallout» الجزء الكم من «Mission: Impossible»؟",
          "options": [
            "الجزء 6",
            "الجزء 4",
            "الجزء 5",
            "الجزء 7"
          ],
          "reasons": [
            "هذا Ghost Protocol وبرج خليفة",
            "هذا Rogue Nation ومشهد الطيارة",
            "هذا Dead Reckoning وجا بعده"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Mission:_Impossible_%E2%80%93_Fallout",
              "quote": "Rogue Nation (2015) and the sixth installment in the Mission: Impossible film series"
            }
          ]
        },
        {
          "key": "mix-part-dark-of-the-moon",
          "variant": "part-number",
          "difficulty": "medium",
          "brief": "«Dark of the Moon» هو الجزء 3 من Transformers.",
          "subject": [
            "Dark of the Moon",
            "Transformers: Dark of the Moon"
          ],
          "prompt": "«Dark of the Moon» الجزء الكم من «Transformers»؟",
          "options": [
            "الجزء 3",
            "الجزء 2",
            "الجزء 4",
            "الجزء 5"
          ],
          "reasons": [
            "نفس الأبطال وقبله على طول",
            "نفس المخرج وبعده على طول",
            "نفس المخرج وآخر أفلامه بالسلسلة"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Transformers:_Dark_of_the_Moon",
              "quote": "Revenge of the Fallen (2009) and the third installment in the Transformers film series"
            }
          ]
        },
        {
          "key": "mix-part-parabellum",
          "variant": "part-number",
          "difficulty": "medium",
          "brief": "«Parabellum» هو الجزء 3 من John Wick.",
          "subject": [
            "Parabellum",
            "John Wick: Chapter 3"
          ],
          "prompt": "«Parabellum» الجزء الكم من «John Wick»؟",
          "options": [
            "الجزء 3",
            "الجزء 1",
            "الجزء 2",
            "الجزء 4"
          ],
          "reasons": [
            "بداية القصة والكلب",
            "انتهى و John مطرود ومطلوب",
            "أطول واحد وفيه درج باريس"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/John_Wick:_Chapter_3_%E2%80%93_Parabellum",
              "quote": "John Wick: Chapter 2 (2017) and the third installment in the John Wick film series"
            }
          ]
        }
      ]
    },
    {
      "familyKey": "character-age",
      "name": "كم عمره في الفيلم؟",
      "description": "عمر شخصية مشهورة وقت الفيلم، مثل ما قاله الفيلم أو صاحبه. السؤال وجوابه من bank بالحرف (content-sources/movies/movies-mix/character-age.json).",
      "playerSolve": "تخيّل شكله، وخمّن.",
      "modality": "numeric-estimation",
      "evidenceType": "none",
      "closestSliderMode": "numeric-range",
      "scalability": "MEDIUM",
      "mechanicFit": {
        "laqatha": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "closest": "EXCELLENT",
        "bomb": "DO_NOT_FORCE"
      },
      "answerModes": [
        "closest"
      ],
      "status": "active",
      "variants": [
        {
          "key": "character-age",
          "name": "كم عمره؟",
          "brief": "How old a famous character is in the film.",
          "closestSliderMode": "numeric-range",
          "evidenceType": "none",
          "capacity": 12
        }
      ],
      "capacity": 12,
      "bank": [
        {
          "key": "mix-age-kevin",
          "variant": "character-age",
          "difficulty": "easy",
          "brief": "عمر Kevin في «Home Alone» 8 سنة.",
          "subject": [
            "Kevin",
            "Kevin McCallister"
          ],
          "prompt": "كم عمر Kevin في «Home Alone»؟",
          "correctValue": 8,
          "slider": {
            "mode": "numeric-range",
            "min": 0,
            "max": 60,
            "step": 1,
            "unit": "سنة"
          },
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Home_Alone",
              "quote": "the film stars Macaulay Culkin as Kevin McCallister, an eight-year-old boy who defends his suburban Chicago home"
            }
          ]
        },
        {
          "key": "mix-age-jack",
          "variant": "character-age",
          "difficulty": "medium",
          "brief": "عمر Jack في «Titanic» 20 سنة.",
          "subject": [
            "Jack",
            "Jack Dawson"
          ],
          "prompt": "كم عمر Jack في «Titanic»؟",
          "correctValue": 20,
          "slider": {
            "mode": "numeric-range",
            "min": 0,
            "max": 60,
            "step": 1,
            "unit": "سنة"
          },
          "readings": [
            {
              "source": "Titanic Fandom",
              "url": "https://titanic.fandom.com/wiki/Jack_Dawson",
              "quote": "Jack Dawson is a 20-year old man who won his and Fabrizio de Rossi's Third Class tickets"
            }
          ]
        },
        {
          "key": "mix-age-rose",
          "variant": "character-age",
          "difficulty": "easy",
          "brief": "عمر Rose في «Titanic» 17 سنة.",
          "subject": [
            "Rose",
            "Rose DeWitt Bukater"
          ],
          "prompt": "كم عمر Rose في «Titanic»؟",
          "correctValue": 17,
          "slider": {
            "mode": "numeric-range",
            "min": 0,
            "max": 60,
            "step": 1,
            "unit": "سنة"
          },
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Titanic_(1997_film)",
              "quote": "In 1912, 17-year-old Rose DeWitt Bukater boards the Titanic in Southampton"
            }
          ]
        },
        {
          "key": "mix-age-marty",
          "variant": "character-age",
          "difficulty": "medium",
          "brief": "عمر Marty McFly في «Back to the Future» 17 سنة.",
          "subject": [
            "Marty McFly",
            "مارتي"
          ],
          "prompt": "كم عمر Marty McFly في «Back to the Future»؟",
          "correctValue": 17,
          "slider": {
            "mode": "numeric-range",
            "min": 0,
            "max": 60,
            "step": 1,
            "unit": "سنة"
          },
          "readings": [
            {
              "source": "Backtothefuture Fandom",
              "url": "https://backtothefuture.fandom.com/wiki/Marty_McFly",
              "quote": "Date of birthJune 12th, 1968 Age (1985)17"
            }
          ]
        },
        {
          "key": "mix-age-anakin",
          "variant": "character-age",
          "difficulty": "medium",
          "brief": "عمر Anakin في «The Phantom Menace» 9 سنة.",
          "subject": [
            "Anakin",
            "Anakin Skywalker"
          ],
          "prompt": "كم عمر Anakin في «The Phantom Menace»؟",
          "correctValue": 9,
          "slider": {
            "mode": "numeric-range",
            "min": 0,
            "max": 60,
            "step": 1,
            "unit": "سنة"
          },
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Star_Wars:_Episode_I_%E2%80%93_The_Phantom_Menace",
              "quote": "Jake Lloyd as Anakin \"Ani\" Skywalker, a nine-year-old slave boy and a skilled pilot"
            }
          ]
        },
        {
          "key": "mix-age-padme",
          "variant": "character-age",
          "difficulty": "hard",
          "brief": "عمر Padmé في «The Phantom Menace» 14 سنة.",
          "subject": [
            "Padmé",
            "Padmé Amidala"
          ],
          "prompt": "كم عمر Padmé في «The Phantom Menace»؟",
          "correctValue": 14,
          "slider": {
            "mode": "numeric-range",
            "min": 0,
            "max": 60,
            "step": 1,
            "unit": "سنة"
          },
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Star_Wars:_Episode_I_%E2%80%93_The_Phantom_Menace",
              "quote": "Natalie Portman as Padmé Amidala, the fourteen-year-old Queen of Naboo"
            }
          ]
        },
        {
          "key": "mix-age-katniss",
          "variant": "character-age",
          "difficulty": "medium",
          "brief": "عمر Katniss في «The Hunger Games» 16 سنة.",
          "subject": [
            "Katniss",
            "Katniss Everdeen"
          ],
          "prompt": "كم عمر Katniss في «The Hunger Games»؟",
          "correctValue": 16,
          "slider": {
            "mode": "numeric-range",
            "min": 0,
            "max": 60,
            "step": 1,
            "unit": "سنة"
          },
          "readings": [
            {
              "source": "Thehungergames Fandom",
              "url": "https://thehungergames.fandom.com/wiki/Katniss_Everdeen",
              "quote": "When she was 16 years old, Katniss volunteered to take the place of her sister"
            }
          ]
        },
        {
          "key": "mix-age-john-connor",
          "variant": "character-age",
          "difficulty": "medium",
          "brief": "عمر John Connor في «Terminator 2» 10 سنة.",
          "subject": [
            "John Connor",
            "جون كونور"
          ],
          "prompt": "كم عمر John Connor في «Terminator 2»؟",
          "correctValue": 10,
          "slider": {
            "mode": "numeric-range",
            "min": 0,
            "max": 60,
            "step": 1,
            "unit": "سنة"
          },
          "readings": [
            {
              "source": "Terminator Fandom",
              "url": "https://terminator.fandom.com/wiki/John_Connor",
              "quote": "shoplifting, disturbing the peace, and vandalism) by the time he was 10 years old"
            }
          ]
        },
        {
          "key": "mix-age-rocky",
          "variant": "character-age",
          "difficulty": "medium",
          "brief": "عمر Rocky في «Rocky» 30 سنة.",
          "subject": [
            "Rocky",
            "Rocky Balboa"
          ],
          "prompt": "كم عمر Rocky في «Rocky»؟",
          "correctValue": 30,
          "slider": {
            "mode": "numeric-range",
            "min": 0,
            "max": 60,
            "step": 1,
            "unit": "سنة"
          },
          "readings": [
            {
              "source": "Rocky Fandom",
              "url": "https://rocky.fandom.com/wiki/Rocky_Balboa",
              "quote": "By 1975, Rocky at 30 years old has a pretty decent record as a boxer"
            }
          ]
        },
        {
          "key": "mix-age-neytiri",
          "variant": "character-age",
          "difficulty": "hard",
          "brief": "عمر Neytiri في «Avatar» 18 سنة.",
          "subject": [
            "Neytiri",
            "نيتيري"
          ],
          "prompt": "كم عمر Neytiri في «Avatar»؟",
          "correctValue": 18,
          "slider": {
            "mode": "numeric-range",
            "min": 0,
            "max": 60,
            "step": 1,
            "unit": "سنة"
          },
          "readings": [
            {
              "source": "James-camerons-avatar Fandom",
              "url": "https://james-camerons-avatar.fandom.com/wiki/Neytiri",
              "quote": "When Neytiri was 18 years old in 2154, she met Jake Sully in the Pandoran forest"
            }
          ]
        },
        {
          "key": "mix-age-elliott",
          "variant": "character-age",
          "difficulty": "medium",
          "brief": "عمر Elliott في «E.T.» 10 سنة.",
          "subject": [
            "Elliott",
            "إليوت"
          ],
          "prompt": "كم عمر Elliott في «E.T.»؟",
          "correctValue": 10,
          "slider": {
            "mode": "numeric-range",
            "min": 0,
            "max": 60,
            "step": 1,
            "unit": "سنة"
          },
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/E.T._the_Extra-Terrestrial",
              "quote": "Henry Thomas as Elliott Taylor, a 10-year-old boy who befriends E.T."
            }
          ]
        },
        {
          "key": "mix-age-mathilda",
          "variant": "character-age",
          "difficulty": "hard",
          "brief": "عمر Mathilda في «Léon» 12 سنة.",
          "subject": [
            "Mathilda",
            "ماتيلدا"
          ],
          "prompt": "كم عمر Mathilda في «Léon»؟",
          "correctValue": 12,
          "slider": {
            "mode": "numeric-range",
            "min": 0,
            "max": 60,
            "step": 1,
            "unit": "سنة"
          },
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/L%C3%A9on:_The_Professional",
              "quote": "reluctantly takes in twelve-year-old Mathilda Lando (Portman) after her family is murdered"
            }
          ]
        }
      ]
    },
    {
      "familyKey": "series-count",
      "name": "كم جزء نزل؟",
      "description": "كم فيلم نزل من سلسلة مشهورة لين تاريخ المصدر. السؤال وجوابه من bank بالحرف (content-sources/movies/movies-mix/series-count.json).",
      "playerSolve": "عدّ اللي شفته، وزد عليه.",
      "modality": "numeric-estimation",
      "evidenceType": "none",
      "closestSliderMode": "numeric-range",
      "scalability": "MEDIUM",
      "mechanicFit": {
        "laqatha": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "closest": "EXCELLENT",
        "bomb": "DO_NOT_FORCE"
      },
      "answerModes": [
        "closest"
      ],
      "status": "active",
      "variants": [
        {
          "key": "series-count",
          "name": "كم فيلم؟",
          "brief": "How many films of a famous series are out.",
          "closestSliderMode": "numeric-range",
          "evidenceType": "none",
          "capacity": 12
        }
      ],
      "capacity": 12,
      "bank": [
        {
          "key": "mix-count-bond",
          "variant": "series-count",
          "difficulty": "easy",
          "brief": "أفلام James Bond الرسمية 25 لين 2021.",
          "subject": [
            "James Bond",
            "جيمس بوند"
          ],
          "prompt": "كم فيلم «James Bond» رسمي لين 2021؟",
          "correctValue": 25,
          "slider": {
            "mode": "numeric-range",
            "min": 0,
            "max": 40,
            "step": 1,
            "unit": "فيلم"
          },
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/List_of_James_Bond_films",
              "quote": "The Eon series currently has twenty-five films, with the most recent, No Time to Die, released in September 2021"
            }
          ]
        },
        {
          "key": "mix-count-star-wars",
          "variant": "series-count",
          "difficulty": "medium",
          "brief": "القصة الأساسية في Star Wars 9 أفلام لين 2019.",
          "subject": [
            "Star Wars",
            "حرب النجوم"
          ],
          "prompt": "كم فيلم أساسي بقصة «Star Wars» لين 2019؟",
          "correctValue": 9,
          "slider": {
            "mode": "numeric-range",
            "min": 0,
            "max": 40,
            "step": 1,
            "unit": "فيلم"
          },
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Star_Wars",
              "quote": "centers on three sets of trilogies, the nine films of which are collectively referred to as the \"Skywalker Saga\""
            }
          ]
        },
        {
          "key": "mix-count-fast",
          "variant": "series-count",
          "difficulty": "easy",
          "brief": "أجزاء Fast & Furious الأساسية 10 لين 2023.",
          "subject": [
            "Fast & Furious",
            "فاست آند فيوريس"
          ],
          "prompt": "كم جزء أساسي من «Fast & Furious» لين 2023؟",
          "correctValue": 10,
          "slider": {
            "mode": "numeric-range",
            "min": 0,
            "max": 40,
            "step": 1,
            "unit": "فيلم"
          },
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Fast_%26_Furious",
              "quote": "An eleventh and final film, Fast Forever, is set to be released in 2028"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Fast_%26_Furious",
              "quote": "1.9 F9 (2021) 1.10 Fast X (2023) 2 Spin-off"
            }
          ]
        },
        {
          "key": "mix-count-mission-impossible",
          "variant": "series-count",
          "difficulty": "easy",
          "brief": "أفلام Mission: Impossible 8 لين 2025.",
          "subject": [
            "Mission: Impossible",
            "المهمة المستحيلة"
          ],
          "prompt": "كم فيلم «Mission: Impossible» نزل لين 2025؟",
          "correctValue": 8,
          "slider": {
            "mode": "numeric-range",
            "min": 0,
            "max": 40,
            "step": 1,
            "unit": "فيلم"
          },
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Mission:_Impossible_(film_series)",
              "quote": "the eighth film, The Final Reckoning, had its theatrical release in late May 2025"
            }
          ]
        },
        {
          "key": "mix-count-jurassic",
          "variant": "series-count",
          "difficulty": "medium",
          "brief": "أفلام Jurassic 7 لين 2025.",
          "subject": [
            "Jurassic Park",
            "Jurassic World"
          ],
          "prompt": "كم فيلم «Jurassic» نزل لين 2025؟",
          "correctValue": 7,
          "slider": {
            "mode": "numeric-range",
            "min": 0,
            "max": 40,
            "step": 1,
            "unit": "فيلم"
          },
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Jurassic_Park",
              "quote": "The film spawned a multimedia franchise that includes six sequels, starting with The Lost World: Jurassic Park"
            }
          ]
        },
        {
          "key": "mix-count-saw",
          "variant": "series-count",
          "difficulty": "medium",
          "brief": "أفلام Saw 10 لين 2023.",
          "subject": [
            "Saw",
            "سو"
          ],
          "prompt": "كم فيلم «Saw» نزل لين 2023؟",
          "correctValue": 10,
          "slider": {
            "mode": "numeric-range",
            "min": 0,
            "max": 40,
            "step": 1,
            "unit": "فيلم"
          },
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Saw_(franchise)",
              "quote": "The tenth film received generally positive reviews from critics, becoming the only film in the franchise to do so. An eleventh fi"
            }
          ]
        },
        {
          "key": "mix-count-home-alone",
          "variant": "series-count",
          "difficulty": "medium",
          "brief": "أفلام Home Alone 6 لين 2021.",
          "subject": [
            "Home Alone",
            "وحدي في المنزل"
          ],
          "prompt": "كم فيلم «Home Alone» نزل لين 2021؟",
          "correctValue": 6,
          "slider": {
            "mode": "numeric-range",
            "min": 0,
            "max": 40,
            "step": 1,
            "unit": "فيلم"
          },
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Home_Alone_(franchise)",
              "quote": "a sixth film in the franchise was produced by the newly renamed 20th Century Studios"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Home_Alone_(franchise)",
              "quote": "Home Sweet Home Alone (2021) Untitled seventh film (TBA)"
            }
          ]
        },
        {
          "key": "mix-count-rocky",
          "variant": "series-count",
          "difficulty": "medium",
          "brief": "أفلام Rocky بدون Creed عددها 6.",
          "subject": [
            "Rocky",
            "روكي"
          ],
          "prompt": "كم فيلم «Rocky» نزل بدون أفلام «Creed»؟",
          "correctValue": 6,
          "slider": {
            "mode": "numeric-range",
            "min": 0,
            "max": 40,
            "step": 1,
            "unit": "فيلم"
          },
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Rocky_(franchise)",
              "quote": "Rocky V (1990), and Rocky Balboa (2006). Stallone wrote each of the five sequels"
            }
          ]
        },
        {
          "key": "mix-count-terminator",
          "variant": "series-count",
          "difficulty": "medium",
          "brief": "أفلام Terminator 6 لين 2019.",
          "subject": [
            "The Terminator",
            "Terminator"
          ],
          "prompt": "كم فيلم «Terminator» نزل لين 2019؟",
          "correctValue": 6,
          "slider": {
            "mode": "numeric-range",
            "min": 0,
            "max": 40,
            "step": 1,
            "unit": "فيلم"
          },
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Terminator_(franchise)",
              "quote": "Terminator: Dark Fate is the sixth installment of the franchise and a direct sequel to Terminator 2: Judgment Day"
            }
          ]
        },
        {
          "key": "mix-count-transformers",
          "variant": "series-count",
          "difficulty": "medium",
          "brief": "أفلام Transformers غير الكرتون 7 لين 2023.",
          "subject": [
            "Transformers",
            "ترانسفورمرز"
          ],
          "prompt": "كم فيلم «Transformers» مو كرتون لين 2023؟",
          "correctValue": 7,
          "slider": {
            "mode": "numeric-range",
            "min": 0,
            "max": 40,
            "step": 1,
            "unit": "فيلم"
          },
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Transformers_(film_series)",
              "quote": "a seventh film, Rise of the Beasts, directed by Steven Caple Jr., was released in 2023"
            }
          ]
        },
        {
          "key": "mix-count-rambo",
          "variant": "series-count",
          "difficulty": "hard",
          "brief": "أفلام Rambo خمسة لين 2019.",
          "subject": [
            "Rambo",
            "رامبو"
          ],
          "prompt": "كم فيلم «Rambo» نزل لين 2019؟",
          "correctValue": 5,
          "slider": {
            "mode": "numeric-range",
            "min": 0,
            "max": 40,
            "step": 1,
            "unit": "فيلم"
          },
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Rambo_(franchise)",
              "quote": "The five films are First Blood (1982), Rambo: First Blood Part II (1985)"
            }
          ]
        },
        {
          "key": "mix-count-final-destination",
          "variant": "series-count",
          "difficulty": "medium",
          "brief": "أفلام Final Destination 6 لين 2025.",
          "subject": [
            "Final Destination",
            "الوجهة النهائية"
          ],
          "prompt": "كم فيلم «Final Destination» نزل لين 2025؟",
          "correctValue": 6,
          "slider": {
            "mode": "numeric-range",
            "min": 0,
            "max": 40,
            "step": 1,
            "unit": "فيلم"
          },
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Final_Destination",
              "quote": "It includes six films, nine novels, and two comic books"
            }
          ]
        }
      ]
    },
    {
      "familyKey": "film-length",
      "name": "كم مدته؟",
      "description": "مدة فيلم مشهور بالدقايق. السؤال وجوابه من bank بالحرف (content-sources/movies/movies-mix/film-length.json).",
      "playerSolve": "تذكّر جلستك في السينما، قصيرة أو طوّلت.",
      "modality": "numeric-estimation",
      "evidenceType": "none",
      "closestSliderMode": "numeric-range",
      "scalability": "MEDIUM",
      "mechanicFit": {
        "laqatha": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "closest": "EXCELLENT",
        "bomb": "DO_NOT_FORCE"
      },
      "answerModes": [
        "closest"
      ],
      "status": "active",
      "variants": [
        {
          "key": "film-length",
          "name": "كم دقيقة؟",
          "brief": "The running time of a famous film.",
          "closestSliderMode": "numeric-range",
          "evidenceType": "none",
          "capacity": 7
        }
      ],
      "capacity": 7,
      "bank": [
        {
          "key": "mix-length-titanic",
          "variant": "film-length",
          "difficulty": "easy",
          "brief": "مدة «Titanic» 195 دقيقة.",
          "subject": [
            "Titanic",
            "تايتنك"
          ],
          "prompt": "كم دقيقة مدة «Titanic»؟",
          "correctValue": 195,
          "slider": {
            "mode": "numeric-range",
            "min": 60,
            "max": 240,
            "step": 1,
            "unit": "دقيقة"
          },
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Titanic_(1997_film)",
              "quote": "Running time195 minutesCountryUnited StatesLanguageEnglish"
            }
          ]
        },
        {
          "key": "mix-length-oppenheimer",
          "variant": "film-length",
          "difficulty": "easy",
          "brief": "مدة «Oppenheimer» 180 دقيقة.",
          "subject": [
            "Oppenheimer",
            "أوبنهايمر"
          ],
          "prompt": "كم دقيقة مدة «Oppenheimer»؟",
          "correctValue": 180,
          "slider": {
            "mode": "numeric-range",
            "min": 60,
            "max": 240,
            "step": 1,
            "unit": "دقيقة"
          },
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Oppenheimer_(film)",
              "quote": "Running time180 minutesCountries United States United Kingdom"
            }
          ]
        },
        {
          "key": "mix-length-godfather",
          "variant": "film-length",
          "difficulty": "medium",
          "brief": "مدة «The Godfather» 175 دقيقة.",
          "subject": [
            "The Godfather",
            "العراب"
          ],
          "prompt": "كم دقيقة مدة «The Godfather»؟",
          "correctValue": 175,
          "slider": {
            "mode": "numeric-range",
            "min": 60,
            "max": 240,
            "step": 1,
            "unit": "دقيقة"
          },
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/The_Godfather",
              "quote": "Running time175 minutesCountryUnited StatesLanguageEnglish"
            }
          ]
        },
        {
          "key": "mix-length-avatar-2",
          "variant": "film-length",
          "difficulty": "medium",
          "brief": "مدة «Avatar: The Way of Water» 192 دقيقة.",
          "subject": [
            "Avatar: The Way of Water",
            "أفاتار 2"
          ],
          "prompt": "كم دقيقة مدة «Avatar: The Way of Water»؟",
          "correctValue": 192,
          "slider": {
            "mode": "numeric-range",
            "min": 60,
            "max": 240,
            "step": 1,
            "unit": "دقيقة"
          },
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Avatar:_The_Way_of_Water",
              "quote": "Running time192 minutesCountryUnited StatesLanguageEnglish"
            }
          ]
        },
        {
          "key": "mix-length-irishman",
          "variant": "film-length",
          "difficulty": "hard",
          "brief": "مدة «The Irishman» 209 دقيقة.",
          "subject": [
            "The Irishman",
            "الأيرلندي"
          ],
          "prompt": "كم دقيقة مدة «The Irishman»؟",
          "correctValue": 209,
          "slider": {
            "mode": "numeric-range",
            "min": 60,
            "max": 240,
            "step": 1,
            "unit": "دقيقة"
          },
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/The_Irishman",
              "quote": "Running time209 minutesCountryUnited StatesLanguageEnglish"
            }
          ]
        },
        {
          "key": "mix-length-interstellar",
          "variant": "film-length",
          "difficulty": "easy",
          "brief": "مدة «Interstellar» 169 دقيقة.",
          "subject": [
            "Interstellar",
            "إنترستيلر"
          ],
          "prompt": "كم دقيقة مدة «Interstellar»؟",
          "correctValue": 169,
          "slider": {
            "mode": "numeric-range",
            "min": 60,
            "max": 240,
            "step": 1,
            "unit": "دقيقة"
          },
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Interstellar_(film)",
              "quote": "Running time169 minutesCountries United States United Kingdom"
            }
          ]
        },
        {
          "key": "mix-length-phone-booth",
          "variant": "film-length",
          "difficulty": "medium",
          "brief": "مدة «Phone Booth» 81 دقيقة.",
          "subject": [
            "Phone Booth",
            "كابينة الهاتف"
          ],
          "prompt": "كم دقيقة مدة «Phone Booth»؟",
          "correctValue": 81,
          "slider": {
            "mode": "numeric-range",
            "min": 60,
            "max": 240,
            "step": 1,
            "unit": "دقيقة"
          },
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Phone_Booth_(film)",
              "quote": "Running time81 minutesCountryUnited StatesLanguageEnglish"
            }
          ]
        }
      ]
    },
    {
      "familyKey": "film-in-drawings",
      "name": "الفيلم بالرسمات",
      "description": "رسمتين أو ثلاث يرسمها المحرك تدل على اسم مشهور. كل اسم من القائمة بالحرف (backend/src/modules/content-engine/domain/drawn-titles.data.ts)، وينسأل مرة وحدة.",
      "playerSolve": "اجمع الرسمات مع بعض وقل الاسم.",
      "modality": "composed-visual",
      "scalability": "MEDIUM",
      "mechanicFit": {
        "laqatha": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE",
        "bomb": "EXCELLENT"
      },
      "answerModes": [
        "match"
      ],
      "status": "active",
      "variants": [
        {
          "key": "drawings",
          "name": "الرسمات",
          "brief": "Two or three drawings that say the title.",
          "capacity": 16,
          "prompt": "وش الفيلم؟"
        }
      ],
      "capacity": 16
    },
    {
      "familyKey": "whose-shadow",
      "name": "ظل مين؟",
      "description": "ظل أسود كامل لشخصية فيلم مشهورة على خلفية سادة، بدون وجه وبدون كتابة. الشخصيات المسموحة بس اللي في answers، وأسماؤهم بالإنجليزي. imageSubject من search، وimageKind «work-or-scene».",
      "playerSolve": "الشكل من برا يكفي.",
      "modality": "image",
      "evidenceType": "image",
      "imageAcquisition": "retrieve",
      "scalability": "MEDIUM",
      "mechanicFit": {
        "laqatha": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE",
        "bomb": "EXCELLENT"
      },
      "answerModes": [
        "match"
      ],
      "status": "active",
      "variants": [
        {
          "key": "shadow",
          "name": "الظل",
          "brief": "The whole character as one black silhouette on a plain background, no face and no writing.",
          "capacity": 9,
          "prompt": "ظل مين هذا؟"
        }
      ],
      "capacity": 9,
      "answers": [
        {
          "answer": "Darth Vader",
          "accepted": [
            "دارث فيدر"
          ],
          "search": "Darth Vader black silhouette"
        },
        {
          "answer": "Yoda",
          "accepted": [
            "يودا"
          ],
          "search": "Yoda black silhouette"
        },
        {
          "answer": "Indiana Jones",
          "accepted": [
            "إنديانا جونز",
            "انديانا جونز"
          ],
          "search": "Indiana Jones black silhouette"
        },
        {
          "answer": "E.T.",
          "accepted": [
            "إي تي",
            "ET"
          ],
          "search": "E.T. black silhouette"
        },
        {
          "answer": "Chewbacca",
          "accepted": [
            "تشوباكا",
            "شوباكا"
          ],
          "search": "Chewbacca black silhouette"
        },
        {
          "answer": "T. rex",
          "accepted": [
            "تي ركس",
            "الديناصور",
            "Tyrannosaurus rex",
            "T-Rex"
          ],
          "search": "T. rex black silhouette"
        },
        {
          "answer": "R2-D2",
          "accepted": [
            "ار تو دي تو",
            "R2D2"
          ],
          "search": "R2-D2 black silhouette"
        },
        {
          "answer": "Rocky",
          "accepted": [
            "روكي",
            "Rocky Balboa"
          ],
          "search": "Rocky black silhouette"
        },
        {
          "answer": "Shrek",
          "accepted": [
            "شريك"
          ],
          "search": "Shrek black silhouette"
        }
      ]
    }
  ]
}
```
