# Scope Knowledge Profile: football-legends

## Identity / Boundaries
Defines exactly what belongs in football-legends and what crosses into other scopes.

## Experience-Native Knowledge
What fans of football-legends know from playing/watching, not from reading wikis.

## Strong Content Territories
Strong: Signature moves, historic rivalries, legendary World Cup goals.

## Weak / Boring Territories
Weak: Friendly match caps, mid-career transfer rumors.

## Evidence Opportunities
Where to find the best IMAGE / AUDIO / TEXT for football-legends.

## Terminology / Aliases
Canonical names and acceptable variants for football-legends.

## Ambiguity Traps
Common pitfalls (e.g., remakes, reboots, localized names) specific to football-legends.

## Scope-Specific Taste
Questions must feel like a satisfying football-legends moment.

### Legacy Taxonomy Data:
# Football Legends Knowledge Base (قاعدة معرفة أساطير كرة القدم)

## Scope Summary
A global celebration of the greatest figures in football history across eras, emphasizing universally recognized legends, career milestones, and iconic historical feats.

## Key Territories & Recognizable Entities
- **The Pantheon of Legends:** Pelé (O Rei / 3 World Cups), Diego Maradona (Hand of God / 1986 hero), Johan Cruyff (Total Football / Ajax / Barcelona), Zinedine Zidane (1998 World Cup / 2002 volley), Ronaldo Nazário (El Fenomeno / 2002 World Cup), Ronaldinho (Joga Bonito / Ballon d'Or 2005), Franz Beckenbauer (Der Kaiser / captain & manager World Cup winner), Lev Yashin (The Black Spider / only GK Ballon d'Or), Ferenc Puskás (Mighty Magyars / Real Madrid / Puskás Award), Eusébio (Black Panther / Benfica / 1966), Michel Platini (3 consecutive Ballons d'Or 1983-85), Marco van Basten, George Best, Bobby Charlton, Garrincha, Zico, Romário, Roberto Baggio, Thierry Henry.
- **Legendary Managers:** Sir Alex Ferguson (Manchester United 26-year dynasty / 13 Premier Leagues), Rinus Michels (Father of Total Football), Johan Cruyff (Dream Team), Arrigo Sacchi (Milan pressing revolution), Bill Shankly & Bob Paisley (Liverpool dynasty), Brian Clough (Nottingham Forest back-to-back European Cups), Helenio Herrera (Catenaccio mastermind), Pep Guardiola, Carlo Ancelotti, José Mourinho.
- **Historic Accolades & Milestones:** Ballon d'Or records, Golden Foot, FIFA World Cup Golden Balls, 1000+ career goals milestones (Pelé, Romário, Bican), iconic shirt numbers (#10, #7, #9, #14).

## Ambiguity Traps & Exclusions
- Ensure questions test recognizable legend milestones rather than minute statistics.
- Avoid obscure journeymen; maintain an undeniable "Legend" threshold.

---

## Mechanic Compatibility Matrix

| # | Family Slug | Arabic Name | أفضل 5 | RYO | Bomb | Closest | Primary Media | Typical Phone Interaction |
|---|---|---|:---:|:---:|:---:|:---:|---|---|
| 1 | `career-path` | مسار اللاعب | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Multiple Choice (4 players) |
| 2 | `player-nickname` | كنية اللاعب | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Multiple Choice (4 players) |
| 3 | `position-recall` | المركز (موقوفة) | DO_NOT_FORCE | **GOOD** | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Multiple Choice (4 positions) |
| 4 | `national-team` | المنتخب | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Multiple Choice (4 teams) |
| 5 | `ballon-dor` | الكرة الذهبية | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Multiple Choice (4 players) |
| 6 | `iconic-moment` | مين في اللحظة المشهورة؟ | DO_NOT_FORCE | **EXCELLENT** | **EXCELLENT** | DO_NOT_FORCE | Image | Multiple Choice (4 options) · Bomb: Match (typed or spoken) |
| 7 | `name-fragment` | جزء من الاسم | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Multiple Choice (4 names) |
| 8 | `odd-player-out` | اللاعب الشاذ | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Multiple Choice (4 players) |
| 9 | `before-after` | أيهما قبل | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Multiple Choice (4 options) |
| 10 | `manager-after` | من اللعب للتدريب | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Multiple Choice (4 options) |
| 11 | `shirt-number` | الرقم | DO_NOT_FORCE | **GOOD** | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Multiple Choice (4 numbers) |
| 12 | `title-count-choice` | كم لقبًا | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | **EXCELLENT** | Text Layout | Multiple Choice (4 numbers) |
| 13 | `season-goals-choice` | كم هدف في موسم | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | **EXCELLENT** | Text Layout | Multiple Choice (4 numbers) |
| 14 | `event-year` | سنة الحدث | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Text only | 1D Numeric Slider |
| 15 | `age-at-moment` | العمر في اللحظة | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Text only | 1D Numeric Slider |
| 16 | `career-total` | إجمالي المسيرة | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Text only | 1D Numeric Slider |
| 17 | `years-between` | الفارق بين حدثين (موقوفة) | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Text only | 1D Numeric Slider |
| 18 | `caps-count` | المباريات الدولية | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Text only | 1D Numeric Slider |
| 19 | `goal-minute` | دقيقة الهدف | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Text only | 1D Numeric Slider |
| 20 | `top5-scorers` | أفضل 5 هدافين | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Ranked list (5) |
| 21 | `top5-ballon-dor` | أكثر 5 بالكرة الذهبية | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Ranked list (5) |
| 22 | `top5-appearances` | أكثر 5 مشاركة | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Ranked list (5) |
| 23 | `top5-transfer-fees` | أغلى 5 صفقات | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Ranked list (5) |
| 24 | `top5-trophies` | أكثر 5 تتويجًا | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Ranked list (5) |
| 25 | `player-photo` | مين هذا اللاعب؟ | DO_NOT_FORCE | **EXCELLENT** | **EXCELLENT** | DO_NOT_FORCE | Image | Multiple Choice (4 names) · Bomb: Match (typed or spoken) |
| 26 | `coach-photo` | مين هذا المدرب؟ | DO_NOT_FORCE | **EXCELLENT** | **EXCELLENT** | DO_NOT_FORCE | Image | Multiple Choice (4 names) · Bomb: Match (typed or spoken) |
| 27 | `trophy-photo` | أي بطولة هذا كأسها؟ | DO_NOT_FORCE | **EXCELLENT** | **EXCELLENT** | DO_NOT_FORCE | Image | Multiple Choice (4 titles) · Bomb: Match (typed or spoken) |
| 28 | `ballon-dor-club` | نادي صاحب الكرة الذهبية | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Multiple Choice (4 options) |
| 29 | `order-position` | موضعه في التسلسل (موقوفة) | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Text only | 1D Slider (Between Anchors) |
| 30 | `character-colour-recall` | تذكّر اللون | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Image | 1D Colour Slider |
| 31 | `voice-mimic` | تقليد الصوت | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Audio | Voice Recording (AI Similarity 0–100%) |
| 32 | `legend-moments` | حكايات الأساطير | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Multiple Choice (4 options) |
| 33 | `legend-nicknames` | ألقاب النجوم | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Multiple Choice (4 options) |
| 34 | `legend-gulf` | نجوم في الخليج | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Multiple Choice (4 options) |
| 35 | `legend-numbers` | أرقام الأساطير (موقوفة) | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Text only | 1D Numeric Slider |

---

## Researched banks (owner, 2026-12-19)

108 سؤال نصي من حقائق مبحوثة: 76 لتحدي اقرأ خصمك و32 لتحدي مين أقرب. كل سؤال وخياراته ورقمه من `bank` بالحرف، والمصادر في `content-sources/football/football-legends/` (التفاصيل والمستبعد في `DATA.md`). كل قالب ينوقف لحاله بـ`"status": "paused"`.

### حكايات الأساطير › مين صاحب الحكاية؟ (`legend-moments` › `who-was-it`)

| السؤال | الجواب | باقي الخيارات |
|---|---|---|
| مين لاعب أرسنال اللي رمى بيتزا على السير أليكس فيرغسون في نفق أولد ترافورد؟ | فابريغاس | أشلي كول، باتريك فييرا، ينز ليمان |
| مين الإيطالي اللي دف الحكم وطيّحه على الأرض في الدوري الإنجليزي سنة 1998؟ | باولو دي كانيو | فابريزيو رافانيلي، جيانلوكا فيالي، بينيتو كاربوني |
| بعد زحلقة جيرارد المشهورة قدام تشيلسي في 2014، مين خطف الكرة وسجل؟ | ديمبا با | ويليان، فيرناندو توريس، صامويل إيتو |
| سواريز عضّ مدافع تشيلسي في 2013. مين كان؟ | إيفانوفيتش | جون تيري، ديفيد لويز، غاري كاهيل |
| مين اللي ركض الملعب كله عشان يحتفل قدام جمهور أرسنال، فريقه القديم؟ | أديبايور | فان بيرسي، سمير نصري، أشلي كول |
| مين سجل هدف بورتو اللي خلّى مورينيو يركض على خط أولد ترافورد في 2004؟ | كوستينيا | بيني مكارثي، ديكو، كارلوس ألبرتو |
| مين لعب الركنية السريعة اللي نوّمت دفاع برشلونة في الـ4-0 بأنفيلد؟ | ترينت أرنولد | أندي روبرتسون، شاكيري، جيمس ميلنر |
| مين سجل هدف الـ6-1 في ريمونتادا برشلونة على باريس سان جيرمان 2017؟ | سيرجي روبيرتو | نيمار، سواريز، جيرارد بيكيه |
| أي حارس رفض يطلع من الملعب لما طلب المدرب تبديله في نهائي كأس الرابطة 2019؟ | كيبا | كورتوا، كاباييرو، إيدرسون |
| مين المهاجم الطويل اللي كان يحتفل برقصة الروبوت؟ | بيتر كراوتش | يان كولر، لوكا توني، نيكولا زيغيتش |
| أي لاعب وسط لبس الرقم 1 وهو مدرب ولاعب في نفس الوقت؟ | إدغار دافيدز | كلارنس سيدورف، جينارو غاتوزو، رود خوليت |
| مين الألماني اللي تمسخر على نفسه واحتفل بغطسة على العشب لما راح توتنهام؟ | كلينسمان | أوليفر بيرهوف، رودي فولر، توماس هاسلر |
| فيرغسون عصّب في غرفة الملابس وشات جزمة. جت في وجه مين؟ | ديفيد بيكهام | روي كين، رايان غيغز، غاري نيفيل |
| مين اللاعب اللي اشتعل حمام بيته من ألعاب نارية؟ | بالوتيلي | كارلوس تيفيز، أنطونيو كاسانو، جوي بارتون |
| مين سجل في الديربي وطلّع جوال وتصوّر سيلفي مع الجمهور؟ | توتي | دي روسي، كلوزه، ديل بييرو |
| مين اللي أعلن وصوله لوس أنجلوس بصفحة كاملة في الجريدة: «عزيزتي لوس أنجلوس، العفو»؟ | إبراهيموفيتش | بيكهام، جيرارد، روبي كين |
| مين قال في مؤتمر صحفي جملته الغريبة عن النوارس اللي تلحق قارب الصيد، وطلع؟ | إريك كانتونا | جوزيه مورينيو، تييري هنري، دافيد جينولا |
| لاعب مجهول اسمه علي ضيا انضم لساوثهامبتون بمكالمة كذب. المتصل ادّعى إنه مين؟ | جورج ويا | عبيدي بيليه، توني ييبواه، نوانكو كانو |
| في نفق هايبري 2005، روي كين تهاوش مع أي لاعب قبل المباراة؟ | باتريك فييرا | أشلي كول، فريدي ليونغبرغ، لورين |
| تدخل روي كين الانتقامي المشهور في 2001 كان على لاعب ولده اليوم نجم. مين؟ | ألفي هالاند | بيتر شمايكل، داني بليند، باتريك كلويفرت |
| أي لاعب من برشلونة وقف له جمهور ريال مدريد وصفق في 2005؟ | رونالدينيو | صامويل إيتو، ديكو، تشافي |
| مين احتفل مع الجمهور في إسبانيا وطاح عليه جدار وكسر رجله؟ | مارتن باليرمو | هيرنان كريسبو، دييغو ميليتو، كلاوديو لوبيز |
| مين الحارس اللي طاحت قزازة عطر على رجله وراح عليه مونديال 2002؟ | كانيزاريس | كاسياس، بيبي رينا، أوليفر كان |
| أي نجم إسباني صار DJ بعد الكورة؟ | ميندييتا | خوان كارلوس فاليرون، روبن باراخا، خوسيبا إتشيبيريا |
| مين مهاجم أرسنال اللي غيّر رقمه من 26 إلى 52؟ | بيندتنر | أديبايور، فان بيرسي، والكوت |
| أي حارس عالمي صار سائق سباقات بعد ما اعتزل؟ | فابيان بارتيز | أوليفر كان، بيتر شمايكل، إدوين فان دير سار |
| أي حارس ألماني ضخّم جسمه وصار مصارع WWE؟ | تيم فيزه | ينز ليمان، رومان فايدنفيلر، رينيه أدلر |
| أي نجم من مانشستر يونايتد صار ممثل سينما بعد الكورة؟ | إريك كانتونا | لويس ساها، دوايت يورك، آندي كول |
| أي فايز بالكرة الذهبية صار رئيس دولة؟ | جورج ويا | أندريه شيفتشينكو، لوثار ماتيوس، أوليغ بلوخين |

### حكايات الأساطير › وش صار؟ (`legend-moments` › `what-happened`)

| السؤال | الجواب | باقي الخيارات |
|---|---|---|
| وش رمى جمهور برشلونة على فيغو بقميص ريال مدريد في كلاسيكو 2002؟ | راس خنزير | ديك ميت، قطة، دمية بقميصه |
| وش سوّى مورينيو بمساعد غوارديولا في هوشة الكلاسيكو 2011؟ | دخّل إصبعه في عينه | رش عليه موية، سحبه من ربطة عنقه، داس على رجله |
| على وش انكتب أول اتفاق بين برشلونة وميسي وهو طفل؟ | منديل | ظهر فاتورة، تذكرة مباراة، كرت أعمال |
| مورينيو قال إنه كان موقوف وتخبّى عشان يدخل على لاعبين تشيلسي. وين؟ | سلة الغسيل | صندوق سيارة المعدات، تحت طاولة المساج، شنطة الكور |
| باجيو انتقل ليوفنتوس ورجع يلعب ضد فيورنتينا، فريقه القديم. وش سوّى لما جت ضربة جزاء؟ | رفض يسددها | سجلها وما احتفل، سددها برا متعمد، سجلها وبكى |
| وش سوّى ميسي قدام جمهور ريال مدريد بعد هدف الفوز القاتل في 2017؟ | رفع قميصه لهم | حط يده ورا أذنه، سكّتهم بإصبعه، جلس على الكرة |
| كيف أصاب ريو فيرديناند ركبته وهو في ليدز؟ | رجله على الطاولة وهو يتابع التلفزيون | طاح من درج الطيارة، ركل باب غرفة الملابس، كان يلعب مع كلبه |
| وش اللي صار لبانيغا في محطة البنزين وكسر رجله؟ | سيارته مشت عليه | انفجر الكفر، طاح عليه الخرطوم، تزحلق بالبنزين |
| ليش غاب أسينسيو عن مباراة لريال مدريد في دوري الأبطال 2017؟ | حبة من حلاقة رجوله | نام عن الباص، لدغته نحلة، تسمم من السوشي |
| كولو توريه تأخر عن بداية الشوط الثاني في مباراة لأرسنال. ليش؟ | لازم يطلع آخر واحد | ضيّع جزمته، كان يتعالج، نسي رقمه الجديد |
| سندرلاند حط في عقد السويدي ستيفان شفارتز بند يمنعه من شي. وش هو؟ | السفر للفضاء | القفز بالمظلة، ركوب الدراجات النارية، التزلج |
| وش اللي رفض بيركامب يسويه مع أرسنال طول سنينه؟ | يركب طيارة | يسدد ضربات الجزاء، ينزل احتياط، يعطي مقابلات |
| رونالدينيو فاز ببطولة كورة وهو في السجن في باراغواي. وش كانت الجائزة؟ | خنزير | كرتون سجاير، تلفزيون، خروف |
| زامورانو تنازل عن الرقم 9 في إنتر. كيف احتفظ فيه بذكاء؟ | لبس 18 وبين الرقمين علامة زايد | لبس 27 لأن مجموعه 9، لبس 99، كتب 9 على الشورت |
| وش كان مكتوب على فانيلة بالوتيلي لما سجل في ديربي مانشستر 2011؟ | Why always me? | Just do it، Who's next?، Sorry not sorry |
| ساحل العاج تأهلت لمونديال 2006. وش سوّى دروغبا في غرفة الملابس على الهوا؟ | ركع وطلب وقف الحرب | أعلن اعتزاله، وعد يبني ملعب، اتصل على الرئيس |
| رونالدو البرازيلي راح ميلان ولقى الـ9 مع إنزاغي. أي رقم لبس؟ | 99 | 90، 18، 80 |

### حكايات الأساطير › على مين كانت؟ (`legend-moments` › `against-whom`)

| السؤال | الجواب | باقي الخيارات |
|---|---|---|
| بيكهام سجل هدف من نص الملعب في 1996. على مين؟ | ويمبلدون | كريستال بالاس، كوفنتري سيتي، ساوثهامبتون |
| طايرة زيدان التاريخية في نهائي دوري الأبطال 2002، على مين كانت؟ | باير ليفركوزن | بايرن ميونخ، فالنسيا، يوفنتوس |
| هنري لمس الكرة بيده وأهّل فرنسا لمونديال 2010. على حساب مين؟ | إيرلندا | النرويج، أوكرانيا، صربيا |
| هيغيتا سوّى صدّة العقرب المشهورة قدام أي منتخب؟ | إنجلترا | إيطاليا، الكاميرون، الأرجنتين |
| فاول روبرتو كارلوس اللي لفّ لفة مستحيلة في 1997، على مين كان؟ | فرنسا | إيطاليا، إنجلترا، هولندا |
| بيركامب لفّ على المدافع بلمسة سحرية وسجل في 2002. على مين؟ | نيوكاسل | ليستر سيتي، أستون فيلا، توتنهام |
| مقصية إبراهيموفيتش من خارج المنطقة في 2012، على أي منتخب؟ | إنجلترا | إيطاليا، فرنسا، الدنمارك |
| طايرة فان باستن من زاوية شبه مستحيلة كانت في نهائي يورو 1988. على مين؟ | الاتحاد السوفييتي | ألمانيا الغربية، إنجلترا، إيطاليا |
| غاسكوين رفع الكرة فوق المدافع وسجل وانسدح يشرب في يورو 96. على مين؟ | اسكتلندا | هولندا، ألمانيا، سويسرا |
| جورج ويا قطع الملعب كله وسجل لميلان في 1996. على مين؟ | هيلاس فيرونا | بارما، سامبدوريا، أودينيزي |
| كانتونا نط وركل واحد من الجمهور في 1995. كان جمهور أي فريق؟ | كريستال بالاس | ليدز يونايتد، ليفربول، تشيلسي |
| بيل نزل احتياط وسجل مقصية في نهائي دوري الأبطال 2018. على مين؟ | ليفربول | يوفنتوس، أتلتيكو مدريد، بايرن ميونخ |
| كريستيانو سجل مقصية وجمهور الخصم وقف يصفق له في 2018. مين الخصم؟ | يوفنتوس | ليفربول، بايرن ميونخ، باريس سان جيرمان |

### ألقاب النجوم › مين صاحب اللقب؟ (`legend-nicknames` › `who-nicknamed`)

| السؤال | الجواب | باقي الخيارات |
|---|---|---|
| أي لاعب لقبوه «الجرسون» لأنه يوصّل الكرات على الصينية؟ | توني كروس | مسعود أوزيل، لوكا مودريتش، تشابي ألونسو |
| مين اللاعب الضخم اللي سمّوه «الدولاب» في فولهام؟ | بوبا ديوب | باتريك فييرا، كريستوفر سامبا، أليو سيسيه |
| مين المهاجم اللي سمّوه «الطيارة الصغيرة» من احتفاله؟ | مونتيلا | فيليبو إنزاغي، ديل فيكيو، كريستيان فييري |
| مين لقبه «القاتل أبو وجه طفولي»؟ | سولشاير | مايكل أوين، تيدي شيرينغهام، روبي فاولر |
| مين لاعب الوسط الهولندي اللي لقبوه «البيتبول»؟ | إدغار دافيدز | كلارنس سيدورف، فيليب كوكو، آرون فينتر |
| مين نجم إنتر اللي لقبوه «التراكتور» لأنه ما يتعب؟ | خافيير زانيتي | إستيبان كامبياسو، ماركو ماتيرازي، مايكون |
| مين «الإمبراطور» في إنتر؟ | أدريانو | رونالدو، كريسبو، أوبافيمي مارتينز |
| مين «صاحب ذيل الحصان الإلهي»؟ | روبرتو باجيو | باولو مالديني، غابرييل باتيستوتا، كلاوديو كانيجيا |
| مين لقبه «البرغوث» من صغره في الأرجنتين؟ | ميسي | سيرجيو أغويرو، كارلوس تيفيز، خافيير سافيولا |

### نجوم في الخليج › أي نادي؟ (`legend-gulf` › `gulf-club`)

| السؤال | الجواب | باقي الخيارات |
|---|---|---|
| وين ختم باتيستوتا مشواره في 2005، في أي نادي خليجي؟ | العربي القطري | السد القطري، الريان القطري، الغرافة القطري |
| غوارديولا لعب في الخليج قبل ما يصير مدرب. مع أي نادي؟ | الأهلي القطري | السد القطري، العربي القطري، الجزيرة الإماراتي |
| أسطورة ريال مدريد راؤول لعب في أي نادي قطري؟ | السد | الريان، العربي، الغرافة |
| أي نجم لبس قميص النصر السعودي في 1998، وهو فايز بالكرة الذهبية؟ | ستويتشكوف | جورج ويا، لوثار ماتيوس، جان بيير بابان |
| بطل العالم 1994 بيبيتو لعب في أي نادي سعودي؟ | الاتحاد | النصر، الهلال، الأهلي |
| كانافارو رفع كأس العالم 2006 وختم مسيرته في أي نادي خليجي؟ | الأهلي الإماراتي | الجزيرة الإماراتي، السد القطري، العربي القطري |
| أي بطل عالم برازيلي لعب للهلال السعودي في آخر السبعينات؟ | ريفيلينو | جيرزينيو، توستاو، كارلوس ألبرتو |
| جورج ويا لعب في أي نادي خليجي؟ | الجزيرة الإماراتي | الأهلي الإماراتي، العربي القطري، الأهلي القطري |

### أرقام الأساطير › رقم القميص (`legend-numbers` › `shirt`)

| السؤال | الجواب | المؤشر |
|---|---|---|
| كم كان رقم رونالدينيو في ميلان؟ | 80 رقم القميص | 1 إلى 99 |
| شيفتشينكو رجع لميلان في 2008 ورقمه القديم مأخوذ. كم لبس؟ | 76 رقم القميص | 1 إلى 99 |
| بوفون رجع ليوفنتوس في 2019 وما أخذ الـ1. كم كان رقمه؟ | 77 رقم القميص | 1 إلى 99 |
| كم كان رقم ليزارازو لما رجع لبايرن ميونخ في 2005؟ | 69 رقم القميص | 1 إلى 99 |
| كم كان رقم ترينت أرنولد في ليفربول؟ | 66 رقم القميص | 1 إلى 99 |
| كم كان رقم بالوتيلي المشهور في سيتي وميلان؟ | 45 رقم القميص | 1 إلى 99 |
| كم كان رقم يايا توريه في مانشستر سيتي؟ | 42 رقم القميص | 1 إلى 99 |
| كم رقم فيل فودين مع مانشستر سيتي في موسم الثلاثية 2022-23؟ | 47 رقم القميص | 1 إلى 99 |
| كم كان رقم ميسي في باريس سان جيرمان؟ | 30 رقم القميص | 1 إلى 99 |
| كم كان رقم جون تيري في تشيلسي؟ | 26 رقم القميص | 1 إلى 99 |
| بيكهام راح ريال مدريد والـ7 عند راؤول. كم رقم اختار؟ | 23 رقم القميص | 1 إلى 99 |
| كم كان رقم شفاينشتايغر في بايرن ميونخ؟ | 31 رقم القميص | 1 إلى 99 |
| دروغبا ما بدأ بالـ11 في تشيلسي. كم كان رقمه أول ما جا؟ | 15 رقم القميص | 1 إلى 99 |
| كم كان رقم رياض محرز في مانشستر سيتي؟ | 26 رقم القميص | 1 إلى 99 |

### أرقام الأساطير › إيقافات ولحظات (`legend-numbers` › `small-count`)

| السؤال | الجواب | المؤشر |
|---|---|---|
| ليفاندوفسكي نزل احتياط قدام فولفسبورغ في 2015 وسجل 5 أهداف. كم دقيقة بين الأول والخامس؟ | 9 دقيقة | 1 إلى 30 |
| كم مباراة انوقف سواريز بعد قضية إيفرا في 2011؟ | 8 مباراة | 1 إلى 30 |
| لاعب دف الحكم بول ألكوك وطيّحه على الأرض في 1998. كم مباراة وقّفوه؟ | 11 مباراة | 1 إلى 30 |
| كم مباراة انوقف جوي بارتون بعد جنونه في مباراة هدف أغويرو 2012؟ | 12 مباراة | 1 إلى 30 |
| كم مباراة انوقف ميتروفيتش، مهاجم الهلال بعدها، لما دف الحكم في 2023؟ | 8 مباراة | 1 إلى 30 |
| كم مباراة انوقف سواريز بعد أول عضة له، مع أياكس؟ | 7 مباراة | 1 إلى 30 |
| كم مباراة انوقف بيبي لما ركل لاعب خيتافي في 2009؟ | 10 مباراة | 1 إلى 30 |

### أرقام الأساطير › رقم قياسي (`legend-numbers` › `big-count`)

| السؤال | الجواب | المؤشر |
|---|---|---|
| كم هدف سجل ميسي في سنة 2012 لحالها؟ | 91 هدف | 1 إلى 150 |
| كم مباراة ورا بعض لعبها أرسنال في الدوري بدون خسارة في أيام «اللي ما ينهزمون»؟ | 49 مباراة | 1 إلى 150 |
| كم ساعة خدمة مجتمع حكموا على كانتونا بعد الركلة الطايرة؟ | 120 ساعة | 1 إلى 150 |
| رونالدو البرازيلي لعب مع برشلونة موسم واحد بس. كم هدف سجل فيه بكل البطولات؟ | 47 هدف | 1 إلى 150 |

### أرقام الأساطير › نهاية المشوار (`legend-numbers` › `career-end`)

| السؤال | الجواب | المؤشر |
|---|---|---|
| توتي ما لعب لنادي غير روما. كم موسم كمّل معهم؟ | 25 موسم | 15 إلى 60 |
| كانتونا اعتزل فجأة وهو في قمته مع مانشستر يونايتد. كم كان عمره؟ | 30 سنة | 15 إلى 60 |
| كم كان عمر هازارد لما أعلن اعتزاله بعد ما خلّص مع ريال مدريد؟ | 32 سنة | 15 إلى 60 |
| كم كان عمر رايان غيغز لما اعتزل اللعب في 2014؟ | 40 سنة | 15 إلى 60 |
| كم كان عمر زلاتان إبراهيموفيتش لما ودّع الكورة في سان سيرو 2023؟ | 41 سنة | 15 إلى 60 |
| كم كان عمر بوفون لما علّق القفازات في 2023؟ | 45 سنة | 15 إلى 60 |
| ستانلي ماثيوز، أول فايز بالكرة الذهبية، كم كان عمره في آخر مباراة له بالدوري الإنجليزي؟ | 50 سنة | 15 إلى 60 |

## Machine-Readable Family Catalog

الكتلة أدناه هي الصورة المهيكلة لعوائل هذا السكوب. أعمدتها الأربعة هي لوح العالم كما يحدده §3.1 من الرودماب: توقيع كرة القدم «أفضل 5» مع النواة المشتركة — اقرأ خصمك ومين أقرب والقنبلة. كل عائلة قنبلة هنا صورة واحدة وجواب واحد قصير، كما يفرض عقد القنبلة، لا سلسلة تسميات.

```akwaan-families
{
  "version": 1,
  "scope": "football.football-legends",
  "families": [
    {
      "familyKey": "career-path",
      "name": "مسار اللاعب",
      "description": "سلسلة أندية مرّ عليها لاعب بالترتيب.",
      "playerSolve": "اقرأ السلسلة من أولها؛ النادي الأول غالبًا يحسمها.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "variants": [
        {
          "key": "three-clubs",
          "name": "ثلاثة أندية",
          "brief": "مسار من ثلاث محطات"
        },
        {
          "key": "four-clubs",
          "name": "أربعة أندية",
          "brief": "مسار أطول"
        },
        {
          "key": "one-club-man",
          "name": "ابن النادي",
          "brief": "لاعب ما غادر ناديه"
        },
        {
          "key": "two-countries",
          "name": "دولتان",
          "brief": "مسار بين دوريين"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "player-nickname",
      "name": "كنية اللاعب",
      "description": "لقب ارتبط بلاعب بين الجماهير.",
      "playerSolve": "الكنية تصف صفة فيه: سرعة، قامة، بلد.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "variants": [
        {
          "key": "speed",
          "name": "السرعة",
          "brief": "كنى ارتبطت بالسرعة"
        },
        {
          "key": "country",
          "name": "البلد",
          "brief": "كنى من الجنسية"
        },
        {
          "key": "style",
          "name": "الأسلوب",
          "brief": "كنى من طريقة اللعب"
        },
        {
          "key": "era",
          "name": "الحقبة",
          "brief": "كنى حقبة معينة"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "position-recall",
      "name": "المركز",
      "description": "مركز لعب فيه لاعب معروف.",
      "playerSolve": "فكّر في موقعه على الملعب لا في أهدافه.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "DO_NOT_FORCE",
        "read-your-opponent": "GOOD",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "variants": [
        {
          "key": "defender",
          "name": "مدافع",
          "brief": "لاعبو الخط الخلفي"
        },
        {
          "key": "midfield",
          "name": "وسط",
          "brief": "صنّاع اللعب"
        },
        {
          "key": "winger",
          "name": "جناح",
          "brief": "لاعبو الأطراف"
        },
        {
          "key": "keeper",
          "name": "حارس",
          "brief": "حراس المرمى"
        }
      ],
      "capacity": 200,
      "status": "paused",
      "pausedReason": "Owner review 2026-12-26: سهلة ومملة."
    },
    {
      "familyKey": "national-team",
      "name": "المنتخب",
      "description": "منتخب لعب له لاعب معروف.",
      "playerSolve": "ابدأ من الاسم وجنسيته الظاهرة ثم تحقق.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "variants": [
        {
          "key": "europe",
          "name": "أوروبا",
          "brief": "لاعبو منتخبات أوروبية"
        },
        {
          "key": "south-america",
          "name": "أمريكا الجنوبية",
          "brief": "لاعبو الجنوب"
        },
        {
          "key": "africa",
          "name": "أفريقيا",
          "brief": "لاعبو أفريقيا"
        },
        {
          "key": "arab",
          "name": "عربي",
          "brief": "لاعبو منتخبات عربية"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "ballon-dor",
      "name": "الكرة الذهبية",
      "description": "جائزة فردية ومن نالها.",
      "playerSolve": "الفائزون قليلون؛ ثبّت الحقبة أولًا.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "variants": [
        {
          "key": "winner",
          "name": "الفائز",
          "brief": "من نال الجائزة"
        },
        {
          "key": "year",
          "name": "السنة",
          "brief": "سنة التتويج"
        },
        {
          "key": "runner-up",
          "name": "الوصيف",
          "brief": "من حلّ ثانيًا"
        },
        {
          "key": "first-from",
          "name": "أول من بلده",
          "brief": "أول فائز من دولته"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "iconic-moment",
      "name": "مين في اللحظة المشهورة؟",
      "description": "صورة من لحظة يعرفها كل متابع لهذا السكوب، والسؤال عن صاحب الصورة لا عن اللحظة. اللحظة هي مصدر الصورة، وهي اللي تخلي الوجه مألوفًا.",
      "playerSolve": "الوجه أو القميص يكفي؛ اللحظة تساعدك تتذكر، بس الجواب هو الاسم أو النادي.",
      "modality": "image",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "EXCELLENT",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice",
        "match"
      ],
      "variants": [
        {
          "key": "player-final",
          "name": "مين اللاعب (لحظة نهائي)",
          "brief": "صورة من نهائي أو مباراة حاسمة",
          "prompt": "مين هذا اللاعب؟"
        },
        {
          "key": "player-comeback",
          "name": "مين اللاعب (ريمونتادا)",
          "brief": "صورة من ريمونتادا أو قلب نتيجة",
          "prompt": "مين هذا اللاعب؟"
        },
        {
          "key": "player-red-card",
          "name": "مين اللاعب (طرد مشهور)",
          "brief": "صورة من طرد غيّر مباراة",
          "prompt": "مين هذا اللاعب؟"
        },
        {
          "key": "kit-moment",
          "name": "النادي من القميص في اللحظة",
          "brief": "صورة من لحظة مشهورة، والمطلوب النادي من القميص",
          "prompt": "أي نادي هذا قميصه؟"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "name-fragment",
      "name": "جزء من الاسم",
      "description": "جزء من اسم لاعب، واللاعب يكمّله.",
      "playerSolve": "الاسم الشهير بين الجماهير هو المطلوب غالبًا.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "variants": [
        {
          "key": "first-name",
          "name": "الاسم الأول",
          "brief": "اللقب معطى"
        },
        {
          "key": "surname",
          "name": "اللقب",
          "brief": "الاسم معطى"
        },
        {
          "key": "full-name",
          "name": "الاسم الكامل",
          "brief": "الاسم الرسمي"
        },
        {
          "key": "initials",
          "name": "الحروف الأولى",
          "brief": "حروف الاسم"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "odd-player-out",
      "name": "اللاعب الشاذ",
      "description": "أربعة لاعبين تجمعهم صفة إلا واحدًا.",
      "playerSolve": "استنتج الصفة من ثلاثة ثم امشِ على الرابع.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "variants": [
        {
          "key": "no-world-cup",
          "name": "بلا مونديال",
          "brief": "من لم يتوّج بكأس العالم"
        },
        {
          "key": "position",
          "name": "مركز مختلف",
          "brief": "لاعب من مركز آخر"
        },
        {
          "key": "country",
          "name": "دولة مختلفة",
          "brief": "لاعب من دولة أخرى"
        },
        {
          "key": "era",
          "name": "حقبة مختلفة",
          "brief": "لاعب من حقبة أخرى"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "before-after",
      "name": "أيهما قبل",
      "description": "حدثان في مسيرتي لاعبين، واللاعب يرتّبهما.",
      "playerSolve": "اربط كل حدث بحقبة تعرفها ثم قارن.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "variants": [
        {
          "key": "two-debuts",
          "name": "أول ظهور",
          "brief": "أي لاعب ظهر أولًا"
        },
        {
          "key": "two-retirements",
          "name": "اعتزالان",
          "brief": "أي اعتزال سبق"
        },
        {
          "key": "two-transfers",
          "name": "انتقالان",
          "brief": "أي انتقال سبق"
        },
        {
          "key": "two-awards",
          "name": "جائزتان",
          "brief": "أي تتويج فردي سبق"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "manager-after",
      "name": "من اللعب للتدريب",
      "description": "لاعب صار مدربًا، واللاعب يربطه بناديه.",
      "playerSolve": "لاعب كبير لا يعني مدربًا كبيرًا؛ تذكّر الوجوه.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "variants": [
        {
          "key": "which-club",
          "name": "أي نادٍ",
          "brief": "النادي الذي درّبه"
        },
        {
          "key": "national",
          "name": "منتخب",
          "brief": "منتخب درّبه"
        },
        {
          "key": "same-club",
          "name": "نفس ناديه",
          "brief": "درّب ناديه السابق"
        },
        {
          "key": "never",
          "name": "لم يدرّب",
          "brief": "من لم يتجه للتدريب"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "shirt-number",
      "name": "الرقم",
      "description": "رقم قميص ارتبط بلاعب.",
      "playerSolve": "الرقم الذي صار يُذكر باسمه هو المقصود.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "DO_NOT_FORCE",
        "read-your-opponent": "GOOD",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "variants": [
        {
          "key": "career-number",
          "name": "رقم المسيرة",
          "brief": "الرقم الذي لازمه"
        },
        {
          "key": "retired",
          "name": "رقم معلّق",
          "brief": "رقم اعتزل معه"
        },
        {
          "key": "changed",
          "name": "رقم تغيّر",
          "brief": "رقم اختلف بين ناديين"
        },
        {
          "key": "national",
          "name": "رقم المنتخب",
          "brief": "رقمه مع منتخبه"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "title-count-choice",
      "name": "كم لقبًا",
      "description": "عدد ألقاب لاعب، بأربعة خيارات.",
      "playerSolve": "قرّب العدد من لاعب تعرف رصيده ثم عدّل.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "multiple_choice",
        "closest"
      ],
      "variants": [
        {
          "key": "individual",
          "name": "فردية",
          "brief": "الجوائز الفردية"
        },
        {
          "key": "league",
          "name": "الدوري",
          "brief": "ألقاب الدوري"
        },
        {
          "key": "europe",
          "name": "أوروبا",
          "brief": "الألقاب القارية"
        },
        {
          "key": "all",
          "name": "المجموع",
          "brief": "كل الألقاب"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "season-goals-choice",
      "status": "paused",
      "pausedReason": "تحتاج مواسم مسجّلة بعدد أهداف الهداف، وهذا السكوب ما عنده سجل مواسم. موقوفة حتى تصل بياناته — لا لعيب في الميكانيكا.",
      "name": "كم هدف في موسم",
      "description": "حصيلة لاعب في موسم محدد، بأربعة خيارات.",
      "playerSolve": "اربطها بموسم تتذكره: هل كان موسمه الكبير؟",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "multiple_choice",
        "closest"
      ],
      "variants": [
        {
          "key": "best-season",
          "name": "أفضل موسم",
          "brief": "موسمه الأعلى تسجيلًا"
        },
        {
          "key": "record",
          "name": "رقم قياسي",
          "brief": "موسم قياسي"
        },
        {
          "key": "debut",
          "name": "موسم أول",
          "brief": "أول موسم"
        },
        {
          "key": "last",
          "name": "موسم أخير",
          "brief": "آخر موسم"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "event-year",
      "name": "سنة الحدث",
      "description": "سنة وقوع حدث في مسيرة لاعب.",
      "playerSolve": "ثبّت الحقبة أولًا ثم ضيّق داخلها.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "variants": [
        {
          "key": "debut",
          "name": "أول ظهور",
          "brief": "سنة أول مباراة"
        },
        {
          "key": "retirement",
          "name": "الاعتزال",
          "brief": "سنة الاعتزال"
        },
        {
          "key": "big-transfer",
          "name": "صفقة كبيرة",
          "brief": "سنة انتقال كبير"
        },
        {
          "key": "award",
          "name": "جائزة",
          "brief": "سنة تتويج فردي"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "age-at-moment",
      "name": "العمر في اللحظة",
      "description": "عمر لاعب لحظة حدث معروف.",
      "playerSolve": "احسب من سنة ميلاده التقريبية إلى سنة الحدث.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "variants": [
        {
          "key": "debut",
          "name": "أول ظهور",
          "brief": "العمر في أول مباراة"
        },
        {
          "key": "first-title",
          "name": "أول لقب",
          "brief": "العمر عند أول تتويج"
        },
        {
          "key": "retirement",
          "name": "الاعتزال",
          "brief": "العمر عند الاعتزال"
        },
        {
          "key": "last-goal",
          "name": "آخر هدف",
          "brief": "العمر عند آخر هدف"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "career-total",
      "name": "إجمالي المسيرة",
      "description": "حصيلة لاعب عبر مسيرته كاملة.",
      "playerSolve": "اضرب معدّل الموسم في عدد المواسم.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "variants": [
        {
          "key": "goals",
          "name": "الأهداف",
          "brief": "أهداف المسيرة"
        },
        {
          "key": "appearances",
          "name": "المباريات",
          "brief": "عدد المباريات"
        },
        {
          "key": "assists",
          "name": "الصناعات",
          "brief": "صناعات المسيرة"
        },
        {
          "key": "trophies",
          "name": "الألقاب",
          "brief": "مجموع الألقاب"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "years-between",
      "name": "الفارق بين حدثين",
      "description": "عدد السنوات بين حدثين في مسيرة لاعب.",
      "playerSolve": "ثبّت أحد الحدثين ثم قِس المسافة للثاني.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "variants": [
        {
          "key": "career-length",
          "name": "طول المسيرة",
          "brief": "من أول مباراة لآخرها"
        },
        {
          "key": "between-titles",
          "name": "بين لقبين",
          "brief": "سنوات بين تتويجين"
        },
        {
          "key": "at-one-club",
          "name": "في نادٍ واحد",
          "brief": "سنوات البقاء في نادٍ"
        },
        {
          "key": "comeback",
          "name": "بين غياب وعودة",
          "brief": "سنوات الابتعاد"
        }
      ],
      "capacity": 200,
      "status": "paused",
      "pausedReason": "Owner review 2026-12-26: وقّفت مثلها في الأغاني لأنها رقم جاف."
    },
    {
      "familyKey": "caps-count",
      "name": "المباريات الدولية",
      "description": "عدد مباريات لاعب مع منتخبه.",
      "playerSolve": "اضرب متوسط المباريات في السنة في سنوات اللعب الدولي.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "variants": [
        {
          "key": "caps",
          "name": "المباريات",
          "brief": "عدد المباريات الدولية"
        },
        {
          "key": "goals",
          "name": "الأهداف الدولية",
          "brief": "أهدافه مع المنتخب"
        },
        {
          "key": "tournaments",
          "name": "البطولات",
          "brief": "عدد البطولات الكبرى"
        },
        {
          "key": "captain",
          "name": "بالشارة",
          "brief": "مباريات حملها الشارة"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "goal-minute",
      "name": "دقيقة الهدف",
      "description": "دقيقة هدف مشهور للاعب.",
      "playerSolve": "هل كان الهدف مبكرًا أم قاتلًا؟ هذا نصف الجواب.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "variants": [
        {
          "key": "famous-goal",
          "name": "هدف مشهور",
          "brief": "دقيقة هدف يعرفه الجميع"
        },
        {
          "key": "last-minute",
          "name": "هدف قاتل",
          "brief": "هدف في الدقائق الأخيرة"
        },
        {
          "key": "final",
          "name": "في نهائي",
          "brief": "هدف في مباراة نهائية"
        },
        {
          "key": "debut-goal",
          "name": "أول هدف",
          "brief": "دقيقة أول هدف"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "top5-scorers",
      "name": "أفضل 5 هدافين",
      "description": "قائمة أكثر خمسة لاعبين تسجيلًا.",
      "playerSolve": "ابدأ بالمعاصرين ثم ارجع للتاريخ.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "EXCELLENT",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "ranking"
      ],
      "variants": [
        {
          "key": "all-time",
          "name": "عبر التاريخ",
          "brief": "هدافو اللعبة"
        },
        {
          "key": "national",
          "name": "مع المنتخبات",
          "brief": "أكثر الهدافين الدوليين"
        },
        {
          "key": "one-club",
          "name": "في نادٍ واحد",
          "brief": "هدافو نادٍ"
        },
        {
          "key": "era",
          "name": "حقبة",
          "brief": "هدافو حقبة"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "top5-ballon-dor",
      "name": "أكثر 5 بالكرة الذهبية",
      "description": "قائمة أكثر خمسة لاعبين نيلًا للجائزة.",
      "playerSolve": "الفائزون أكثر من مرة قليلون جدًا.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "EXCELLENT",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "ranking"
      ],
      "variants": [
        {
          "key": "wins",
          "name": "عدد المرات",
          "brief": "بعدد التتويجات"
        },
        {
          "key": "country",
          "name": "بالدولة",
          "brief": "الأكثر من دولة"
        },
        {
          "key": "position",
          "name": "بالمركز",
          "brief": "الأكثر من مركز"
        },
        {
          "key": "era",
          "name": "بالحقبة",
          "brief": "الأكثر في حقبة"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "top5-appearances",
      "name": "أكثر 5 مشاركة",
      "description": "قائمة أكثر خمسة لاعبين خوضًا للمباريات.",
      "playerSolve": "طول المسيرة أهم من المستوى هنا.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "EXCELLENT",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "ranking"
      ],
      "variants": [
        {
          "key": "career",
          "name": "المسيرة",
          "brief": "أكثر المباريات"
        },
        {
          "key": "national",
          "name": "مع المنتخب",
          "brief": "أكثر المباريات الدولية"
        },
        {
          "key": "one-club",
          "name": "في نادٍ واحد",
          "brief": "الأكثر مع نادٍ"
        },
        {
          "key": "keepers",
          "name": "الحراس",
          "brief": "أكثر الحراس مشاركة"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "top5-transfer-fees",
      "name": "أغلى 5 صفقات",
      "description": "قائمة أغلى خمس صفقات ارتبطت بلاعبين كبار.",
      "playerSolve": "الصفقات الحديثة تتصدر عادة.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "EXCELLENT",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "ranking"
      ],
      "variants": [
        {
          "key": "all-time",
          "name": "عبر التاريخ",
          "brief": "أغلى الصفقات"
        },
        {
          "key": "position",
          "name": "بالمركز",
          "brief": "أغلى صفقات مركز"
        },
        {
          "key": "era",
          "name": "بالحقبة",
          "brief": "أغلى صفقات حقبة"
        },
        {
          "key": "young",
          "name": "الصغار",
          "brief": "أغلى صفقات اللاعبين الصغار"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "top5-trophies",
      "name": "أكثر 5 تتويجًا",
      "description": "قائمة أكثر خمسة لاعبين حصدًا للألقاب.",
      "playerSolve": "من لعب لأندية كبيرة طويلًا يتصدر.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "EXCELLENT",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "ranking"
      ],
      "variants": [
        {
          "key": "all",
          "name": "كل الألقاب",
          "brief": "مجموع الألقاب"
        },
        {
          "key": "europe",
          "name": "أوروبا",
          "brief": "الألقاب القارية"
        },
        {
          "key": "league",
          "name": "الدوري",
          "brief": "ألقاب الدوري"
        },
        {
          "key": "national",
          "name": "مع المنتخب",
          "brief": "ألقاب المنتخبات"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "player-photo",
      "name": "مين هذا اللاعب؟",
      "description": "صورة لاعب، واللاعب يسمّيه.",
      "playerSolve": "الوجه أو القميص يكفي؛ قل الاسم المشهور.",
      "modality": "image",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "EXCELLENT",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice",
        "match"
      ],
      "variants": [
        {
          "key": "name-current",
          "name": "مين اللاعب (لاعب اليوم)",
          "brief": "لاعب من الجيل الحالي",
          "prompt": "مين هذا اللاعب؟"
        },
        {
          "key": "name-legend",
          "name": "مين اللاعب (أسطورة)",
          "brief": "لاعب من تاريخ هذا السكوب",
          "prompt": "مين هذا اللاعب؟"
        },
        {
          "key": "name-young",
          "name": "مين اللاعب (في بدايته)",
          "brief": "صورة قديمة للاعب في أول مسيرته",
          "prompt": "مين هذا اللاعب؟"
        },
        {
          "key": "name-celebration",
          "name": "مين اللاعب (لحظة احتفال)",
          "brief": "صورة من احتفال باللقب أو بهدف",
          "prompt": "مين هذا اللاعب؟"
        },
        {
          "key": "country-current",
          "name": "بلد اللاعب (لاعب اليوم)",
          "brief": "لاعب حالي بقميص نادٍ؛ القميص لا يذكر بلده",
          "prompt": "من أي بلد هذا اللاعب؟"
        },
        {
          "key": "country-legend",
          "name": "بلد اللاعب (أسطورة)",
          "brief": "أسطورة بقميص نادٍ؛ القميص لا يذكر بلده",
          "prompt": "من أي بلد هذا اللاعب؟"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "coach-photo",
      "name": "مين هذا المدرب؟",
      "description": "صورة مدرب، واللاعب يسمّيه.",
      "playerSolve": "الوجه وبدلة الملعب؛ قل الاسم المشهور.",
      "modality": "image",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "EXCELLENT",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice",
        "match"
      ],
      "variants": [
        {
          "key": "name-current",
          "name": "مين المدرب (مدرب اليوم)",
          "brief": "مدرب من الحقبة الحالية",
          "prompt": "مين هذا المدرب؟"
        },
        {
          "key": "name-historic",
          "name": "مين المدرب (مدرب تاريخي)",
          "brief": "مدرب من حقبة سابقة",
          "prompt": "مين هذا المدرب؟"
        },
        {
          "key": "name-touchline",
          "name": "مين المدرب (على الخط)",
          "brief": "صورة من جانب الملعب",
          "prompt": "مين هذا المدرب؟"
        },
        {
          "key": "country",
          "name": "بلد المدرب",
          "brief": "مدرب أجنبي عن هذا السكوب؛ الصورة لا تذكر بلده",
          "prompt": "من أي بلد هذا المدرب؟"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "trophy-photo",
      "name": "أي بطولة هذا كأسها؟",
      "description": "صورة كأس أو ميدالية، واللاعب يسمّي البطولة.",
      "playerSolve": "شكل الكأس وحده يميّز كل بطولة.",
      "modality": "image",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "EXCELLENT",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice",
        "match"
      ],
      "variants": [
        {
          "key": "league",
          "name": "كأس الدوري",
          "brief": "كأس بطولة محلية"
        },
        {
          "key": "cup",
          "name": "كأس محلية",
          "brief": "كأس مسابقة الكأس"
        },
        {
          "key": "continental",
          "name": "قاري",
          "brief": "كأس بطولة قارية"
        },
        {
          "key": "medal",
          "name": "ميدالية",
          "brief": "ميدالية أو درع"
        }
      ],
      "capacity": 200,
      "status": "paused",
      "pausedReason": "كل كأس يشبه كل كأس في الصورة، فاللاعب يخمّن لا يعرف. قرار معاذ 2026-11-30: تبقى موقوفة لا مُلغاة — تُستأنف مستقبلًا إن احتجنا توسيع العائلات، وحينها تحتاج زاوية تميّز الكأس عن غيره لا صورة مجردة له."
    },
    {
      "familyKey": "ballon-dor-club",
      "name": "نادي صاحب الكرة الذهبية",
      "description": "فائز بالكرة الذهبية في سنة محددة، واللاعب يحدد ناديه حينها.",
      "playerSolve": "كثير منهم بدّلوا أنديتهم؛ السؤال عن سنة الجائزة لا عن المسيرة.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "variants": [
        {
          "key": "nineties",
          "name": "التسعينات",
          "brief": "فائزو التسعينات"
        },
        {
          "key": "two-thousands",
          "name": "الألفينات",
          "brief": "فائزو العقد الأول"
        },
        {
          "key": "recent",
          "name": "سنوات حديثة",
          "brief": "فائزو العقد الأخير"
        },
        {
          "key": "after-move",
          "name": "بعد انتقاله",
          "brief": "فائز نالها مع نادٍ انتقل له حديثًا"
        }
      ],
      "capacity": 35
    },
    {
      "familyKey": "order-position",
      "name": "موضعه في التسلسل",
      "description": "موضع شي من أساطير الكرة على خط زمني بين مرساتين معروفتين، بدون أي أرقام أو سنوات في السؤال. الحدث: بطولة أو انتقال أو مباراة مشهورة، وين تقع بين حدثين معروفين. ممنوع القوائم الصغيرة (أقل من 8 عناصر بين المرساتين) وممنوع صياغة «قبل/بعد مباشرة» (D-134).",
      "playerSolve": "ثبّت المرساتين على طرفي الخط ثم قدّر وين يقع المطلوب بينهما.",
      "modality": "position-estimation",
      "evidenceType": "none",
      "closestSliderMode": "between-anchors",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "status": "paused",
      "pausedReason": "Owner review 2026-12-26: جملتها طويلة ولازم تنقرا مرتين.",
      "variants": [
        {
          "key": "event",
          "name": "بين حدثين",
          "brief": "موضع حدث مشهور بين حدثين متباعدين معروفين",
          "closestSliderMode": "between-anchors"
        },
        {
          "key": "player-career",
          "name": "في مسيرة لاعب",
          "brief": "موضع لحظة في مسيرة لاعب معروف بين بدايتها ونهايتها",
          "closestSliderMode": "between-anchors"
        }
      ],
      "capacity": 100
    },
    {
      "familyKey": "character-colour-recall",
      "name": "تذكّر اللون",
      "description": "تُعرض لقطة أصلية من أساطير الكرة فيها الشخصية أو العنصر المطلوب بالألوان 3 ثوانٍ ثم تتحول أبيض وأسود، ويختار اللاعبون درجة لون قطعة واضحة ومشبّعة على دائرة الألوان 0..360°. القطعة لون قميص نادي أو منتخب الأسطورة الأساسي أو لون مميز في شعاره. ممنوع الأسود والأبيض والرمادي والبني الباهت، وممنوع ذكر اسم اللون في السؤال. الصورة يجيبها المحرك، لا رسمة ولا جسم عام (بالون أو هدية أو مظلة)، والسؤال يسمّي القطعة في الصورة مثل «تذكّر لون بدلة هذا البطل». المحرك يقيس درجة اللون من الصورة المجلوبة (D-134، مثل الأنمي).",
      "playerSolve": "ثبّت لون القطعة المطلوبة في الصورة خلال 3 ثوانٍ ثم اختر أقرب درجة لها على دائرة الألوان.",
      "modality": "image",
      "evidenceType": "image",
      "closestSliderMode": "colour-hue",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "status": "active",
      "variants": [
        {
          "key": "home-kit",
          "name": "لون القميص",
          "brief": "اللون الأساسي لقميص نادي أو منتخب الأسطورة (ممنوع الأبيض والأسود)",
          "closestSliderMode": "colour-hue"
        },
        {
          "key": "crest",
          "name": "لون الشعار",
          "brief": "لون مميز في شعار نادي أو منتخب الأسطورة",
          "closestSliderMode": "colour-hue"
        }
      ],
      "capacity": 80
    },
    {
      "familyKey": "voice-mimic",
      "name": "تقليد الصوت",
      "description": "مقطع صوتي قصير (3–8 ثوانٍ) من مباريات كرة القدم، ويقلّده اللاعبون بالتسجيل ويحكم الذكاء الاصطناعي الأقرب للنبرة والأداء (0–100%). تعليق مشهور أو صرخة جمهور أيقونية (مثل صرخة هدف معلّق معروف). (D-129، D-134).",
      "playerSolve": "اسمع نبرة المقطع الأصلي وإيقاعه وقلّده بأقرب إحساس. الصوت أصلي من اللعبة: المحرك يدوّر عليه في ويكي اللعبة ويعرضه على المراجع. المقطع يرفعه المراجع من شاشة المراجعة.",
      "modality": "audio",
      "evidenceType": "audio",
      "closestSliderMode": "voice-mimic",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "status": "paused",
      "variants": [
        {
          "key": "commentary",
          "name": "تعليق مشهور",
          "brief": "لحظة تعليق أيقونية بنبرة مميزة، نوع speech",
          "closestSliderMode": "voice-mimic"
        }
      ],
      "capacity": 40,
      "pausedReason": "ما فيه ويكي صوت لكرة القدم يدوّر فيه المحرك، والمقطع يحتاج رفعًا يدويًا. تنتظر مصدر صوت (D-134)."
    },
    {
      "familyKey": "legend-moments",
      "name": "حكايات الأساطير",
      "description": "حكاية أو لقطة مشهورة من مسيرة نجم: مين صاحبها، وش صار، وعلى مين كانت. السؤال وجوابه من bank بالحرف (content-sources/football/football-legends/legend-moments.json).",
      "playerSolve": "تتذكر الحكاية وتختار بطلها أو تفاصيلها",
      "modality": "text",
      "mechanicFit": {
        "top-5": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "status": "active",
      "evidenceType": "none",
      "variants": [
        {
          "key": "who-was-it",
          "name": "مين صاحب الحكاية؟",
          "brief": "نجم ورا لقطة أو قصة مشهورة؛ السؤال والخيارات من bank بالحرف.",
          "evidenceType": "none",
          "capacity": 29
        },
        {
          "key": "what-happened",
          "name": "وش صار؟",
          "brief": "التفصيلة الغريبة في قصة نجم؛ السؤال والخيارات من bank بالحرف.",
          "evidenceType": "none",
          "capacity": 17
        },
        {
          "key": "against-whom",
          "name": "على مين كانت؟",
          "brief": "خصم هدف أو لقطة مشهورة؛ السؤال والخيارات من bank بالحرف.",
          "batchShare": 0.2,
          "evidenceType": "none",
          "capacity": 13
        }
      ],
      "bank": [
        {
          "key": "lg-pizza",
          "variant": "who-was-it",
          "difficulty": "easy",
          "brief": "Cesc Fàbregas threw the pizza that hit Alex Ferguson in 2004. (sources in content-sources/football/football-legends/legend-moments.json). Text question, no picture.",
          "subject": [
            "Cesc Fàbregas",
            "Alex Ferguson",
            "2004"
          ],
          "readings": [
            {
              "source": "FourFourTwo",
              "url": "https://fourfourtwo.com/news/pizzagate-settled-cesc-fabregas-admits-throwing-pizza-alex-fergusons-face",
              "quote": "Fabregas then gestured to confirm the pizza had hit Ferguson on the side of his face."
            },
            {
              "source": "Irish Examiner",
              "url": "https://www.irishexaminer.com/sport/soccer/arid-30808507.html",
              "quote": "Fabregas was asked where the pizza struck Ferguson and indicated it was on the Scot's cheek."
            },
            {
              "source": "theScore",
              "url": "https://www.thescore.com/epl/news/1347935",
              "quote": "\"They say it was Cesc Fabregas who threw the pizza at me but, to this day, I have no idea who the culprit is."
            }
          ],
          "prompt": "مين لاعب أرسنال اللي رمى بيتزا على السير أليكس فيرغسون في نفق أولد ترافورد؟",
          "options": [
            "فابريغاس",
            "أشلي كول",
            "باتريك فييرا",
            "ينز ليمان"
          ],
          "reasons": [
            "كان في أرسنال نفس الليلة",
            "قائد أرسنال نفس الليلة",
            "حارس أرسنال نفس الليلة"
          ]
        },
        {
          "key": "lg-alcock",
          "variant": "who-was-it",
          "difficulty": "medium",
          "brief": "Paolo Di Canio pushed over referee Paul Alcock in 1998. (sources in content-sources/football/football-legends/legend-moments.json). Text question, no picture.",
          "subject": [
            "Paolo Di Canio",
            "1998"
          ],
          "readings": [
            {
              "source": "ESPN",
              "url": "https://global.espn.com/football/story/_/id/37637746/english-footballs-longest-bans-suarez-cantona-eclipse-mitrovics-8-game-suspension",
              "quote": "The combustible Di Canio was sent off while playing for Sheffield Wednesday for pushing referee Paul Alcock during a game against Arsenal in September 1998."
            },
            {
              "source": "WhatCulture",
              "url": "https://whatculture.com/sport/10-notorious-long-bans-football-history",
              "quote": "During a match between Wednesday and Arsenal in 1998, Di Canio was sent off by referee Paul Alcock for an incident that he clearly didn't believe was worthy of the punishment."
            },
            {
              "source": "FourFourTwo",
              "url": "https://www.fourfourtwo.com/features/the-most-eccentric-characters-in-football",
              "quote": "A proper Premier League madman, Paolo Di Canio gained notoriety for his shove on referee Paul Alcock during his Sheffield Wednesday days (ok, Alcock made a right meal of it, but Di Canio still got an 11-match ban)."
            }
          ],
          "prompt": "مين الإيطالي اللي دف الحكم وطيّحه على الأرض في الدوري الإنجليزي سنة 1998؟",
          "options": [
            "باولو دي كانيو",
            "فابريزيو رافانيلي",
            "جيانلوكا فيالي",
            "بينيتو كاربوني"
          ],
          "reasons": [
            "إيطالي لعب في الدوري الإنجليزي في التسعينات",
            "إيطالي كان في تشيلسي نفس السنة",
            "زميله في نفس الفريق"
          ]
        },
        {
          "key": "lg-demba-ba",
          "variant": "who-was-it",
          "difficulty": "easy",
          "brief": "Demba Ba scored after Steven Gerrard's slip in 2014. (sources in content-sources/football/football-legends/legend-moments.json). Text question, no picture.",
          "subject": [
            "Demba Ba",
            "Steven Gerrard",
            "2014"
          ],
          "readings": [
            {
              "source": "Sportskeeda",
              "url": "https://sportskeeda.com/football/10-most-iconic-premier-league-moments-of-the-decade",
              "quote": "Near the half-time mark, however, all of Liverpool's season came undone - going to receive a bad pass from defender Mamadou Sakho, Gerrard slipped and an opportunistic Demba Ba stole the ball and ran half the pitch to finish past Simon Mignolet."
            },
            {
              "source": "Sky Sports",
              "url": "https://www.skysports.com/football/news/11685/12670372/thirty-years-of-the-premier-league-the-most-memorable-moments",
              "quote": "Steven Gerrard's costly slip against Chelsea as Demba Ba scored and ultimately gave Man City the edge for the PL title"
            }
          ],
          "prompt": "بعد زحلقة جيرارد المشهورة قدام تشيلسي في 2014، مين خطف الكرة وسجل؟",
          "options": [
            "ديمبا با",
            "ويليان",
            "فيرناندو توريس",
            "صامويل إيتو"
          ],
          "reasons": [
            "سجل الهدف الثاني في نفس المباراة",
            "هو اللي صنع الهدف الثاني في نفس المباراة",
            "من مهاجمين تشيلسي نفس الموسم"
          ]
        },
        {
          "key": "lg-ivanovic",
          "variant": "who-was-it",
          "difficulty": "medium",
          "brief": "Luis Suárez bit Branislav Ivanović in 2013. (sources in content-sources/football/football-legends/legend-moments.json). Text question, no picture.",
          "subject": [
            "Luis Suárez",
            "Branislav Ivanović",
            "2013"
          ],
          "readings": [
            {
              "source": "ESPN",
              "url": "https://global.espn.com/football/story/_/id/37637746/english-footballs-longest-bans-suarez-cantona-eclipse-mitrovics-8-game-suspension",
              "quote": "Luis Suarez (right) missed the end of Liverpool's season after biting Chelsea's Branislav Ivanovic."
            },
            {
              "source": "Sports Illustrated",
              "url": "https://www.si.com/soccer/2020/05/06/luis-suarez-handball-uruguay-ghana-2010-world-cup",
              "quote": "Two further biting incidents would come in subsequent years: in 2013, he bit Chelsea's Branislav Ivanovic while playing for Liverpool; in the 2014 World Cup, he bit Italy's Giorgio Chiellini."
            },
            {
              "source": "WhatCulture",
              "url": "https://whatculture.com/sport/10-notorious-long-bans-football-history",
              "quote": "For the racial abuse, he was slapped with an eight-match ban from the FA, but that wasn't the only incident of note Suarez had with a Premier League opponent, as in April 2013, Branislav Ivanovic became the second player to feel the cold, hard edge of Suarez's teeth. This time the FA took a more serious stance, and imposed a ten-match ban, which put him off from biting forever."
            }
          ],
          "prompt": "سواريز عضّ مدافع تشيلسي في 2013. مين كان؟",
          "options": [
            "إيفانوفيتش",
            "جون تيري",
            "ديفيد لويز",
            "غاري كاهيل"
          ],
          "reasons": [
            "قائد تشيلسي نفس الموسم",
            "مدافع تشيلسي نفس الموسم",
            "مدافع تشيلسي نفس الموسم"
          ]
        },
        {
          "key": "lg-adebayor",
          "variant": "who-was-it",
          "difficulty": "easy",
          "brief": "Emmanuel Adebayor ran the length of the pitch to celebrate in front of Arsenal fans in 2009. (sources in content-sources/football/football-legends/legend-moments.json). Text question, no picture.",
          "subject": [
            "Emmanuel Adebayor",
            "2009"
          ],
          "readings": [
            {
              "source": "theScore",
              "url": "https://www.thescore.com/mls/news/1972755",
              "quote": "When Adebayor scored, he sprinted the length of the pitch to celebrate in front of the Arsenal fans who'd spent the entire match tormenting him."
            },
            {
              "source": "FourFourTwo",
              "url": "https://www.fourfourtwo.com/features/the-most-iconic-goal-celebrations",
              "quote": "After scoring a header to make it 3-1 to City, Adebayor turned and sprinted 90 yards to celebrate in front of the Arsenal end, sinking to his knees in front of the travelling supporters."
            },
            {
              "source": "Sports Illustrated",
              "url": "https://www.si.com/soccer/greatest-goal-celebrations-all-time-ranked",
              "quote": "Emmanuel Adebayor loved celebrating against his former club a bit too much. | Shaun Botterill/Getty Images"
            }
          ],
          "prompt": "مين اللي ركض الملعب كله عشان يحتفل قدام جمهور أرسنال، فريقه القديم؟",
          "options": [
            "أديبايور",
            "فان بيرسي",
            "سمير نصري",
            "أشلي كول"
          ],
          "reasons": [
            "ترك أرسنال لمانشستر يونايتد وما سوّاها",
            "ترك أرسنال لسيتي وما سوّاها",
            "ترك أرسنال لتشيلسي وما سوّاها"
          ]
        },
        {
          "key": "lg-costinha",
          "variant": "who-was-it",
          "difficulty": "hard",
          "brief": "Costinha scored Porto's late equaliser at Old Trafford in 2004, before Mourinho's touchline run. (sources in content-sources/football/football-legends/legend-moments.json). Text question, no picture.",
          "subject": [
            "Costinha",
            "Porto 2004"
          ],
          "readings": [
            {
              "source": "FourFourTwo",
              "url": "https://www.fourfourtwo.com/features/iconic-champions-league-images",
              "quote": "After Costinha scored in the 90th minute to put Porto ahead and all but through, Mourinho galloped down the Old Trafford touchline like a man possessed."
            },
            {
              "source": "Bleacher Report",
              "url": "https://bleacherreport.com/articles/1127531-20-greatest-moments-in-champions-league-history",
              "quote": "In 2004, FC Porto player Costinha scored a last-minute goal against Manchester United to put the Portuguese team through to the quarterfinals on goal difference."
            },
            {
              "source": "90min",
              "url": "https://www.90min.com/posts/the-greatest-champions-league-moments-of-all-time-ranked",
              "quote": "With time winding down, Costinha pounced on a loose ball in the box to give Porto the advantage once again, after which Mourinho went sprinting down the Old Trafford touchline."
            }
          ],
          "prompt": "مين سجل هدف بورتو اللي خلّى مورينيو يركض على خط أولد ترافورد في 2004؟",
          "options": [
            "كوستينيا",
            "بيني مكارثي",
            "ديكو",
            "كارلوس ألبرتو"
          ],
          "reasons": [
            "سجل هدفين في مباراة الذهاب",
            "نجم بورتو نفس الموسم",
            "سجل في النهائي نفس الموسم"
          ]
        },
        {
          "key": "lg-taa",
          "variant": "who-was-it",
          "difficulty": "medium",
          "brief": "Trent Alexander-Arnold took the quick corner for Origi against Barcelona in 2019. (sources in content-sources/football/football-legends/legend-moments.json). Text question, no picture.",
          "subject": [
            "Trent Alexander-Arnold",
            "Liverpool 2019"
          ],
          "readings": [
            {
              "source": "FourFourTwo",
              "url": "https://www.fourfourtwo.com/features/iconic-champions-league-images",
              "quote": "Trailing 3-0 to Barcelona from the first leg, Jurgen Klopp’s Reds harnessed the famous Anfield atmosphere to blow Messi and co. away with a stunning 4-0 victory – capped by Divock Origi’s strike from Trent Alexander-Arnold’s instantly iconic quickly taken corner."
            },
            {
              "source": "90min",
              "url": "https://www.90min.com/posts/the-greatest-champions-league-moments-of-all-time-ranked",
              "quote": "Trent Alexander-Arnold's quick corner, 2018/19"
            }
          ],
          "prompt": "مين لعب الركنية السريعة اللي نوّمت دفاع برشلونة في الـ4-0 بأنفيلد؟",
          "options": [
            "ترينت أرنولد",
            "أندي روبرتسون",
            "شاكيري",
            "جيمس ميلنر"
          ],
          "reasons": [
            "طلع مصاب بين الشوطين",
            "كان واقف عند الركنية نفسها",
            "لعب نفس المباراة"
          ]
        },
        {
          "key": "lg-sergi",
          "variant": "who-was-it",
          "difficulty": "medium",
          "brief": "Sergi Roberto scored the 95th-minute goal in Barcelona's 6-1 over PSG in 2017. (sources in content-sources/football/football-legends/legend-moments.json). Text question, no picture.",
          "subject": [
            "Sergi Roberto",
            "Barcelona 6-1 PSG"
          ],
          "readings": [
            {
              "source": "90min",
              "url": "https://www.90min.com/posts/the-greatest-champions-league-moments-of-all-time-ranked",
              "quote": "However, Neymar scored twice in three late minutes with a free kick and a penalty, before Sergi Roberto popped up in the 95th minute to poke in and complete one of the all-time great Champions League comebacks."
            },
            {
              "source": "FourFourTwo",
              "url": "https://www.fourfourtwo.com/features/iconic-champions-league-images",
              "quote": "Sergi Roberto celebrates scoring one of the most notable goals in Barcelona's history"
            }
          ],
          "prompt": "مين سجل هدف الـ6-1 في ريمونتادا برشلونة على باريس سان جيرمان 2017؟",
          "options": [
            "سيرجي روبيرتو",
            "نيمار",
            "سواريز",
            "جيرارد بيكيه"
          ],
          "reasons": [
            "سجل الهدف الرابع والخامس في نفس المباراة",
            "سجل أول هدف في نفس المباراة",
            "لعب نفس المباراة وما سجل"
          ]
        },
        {
          "key": "lg-kepa",
          "variant": "who-was-it",
          "difficulty": "easy",
          "brief": "Kepa refused to be substituted in the 2019 League Cup final. (sources in content-sources/football/football-legends/legend-moments.json). Text question, no picture.",
          "subject": [
            "Kepa Arrizabalaga",
            "2019"
          ],
          "readings": [
            {
              "source": "The Irish Times",
              "url": "https://www.irishtimes.com/sport/soccer/english-soccer/astonishing-scenes-as-arrizabalaga-publicly-defies-manager-sarri-1.3804074",
              "quote": "Instead Kepa just refused to leave the pitch."
            },
            {
              "source": "FourFourTwo",
              "url": "https://www.fourfourtwo.com/features/infamous-bust-ups-between-players-and-managers",
              "quote": "But he wasn’t able to make the substitution… Kepa Arrizabalaga defied his manager by refusing to leave the pitch and stayed on for the shootout – which Chelsea lost."
            },
            {
              "source": "Bleacher Report",
              "url": "https://bleacherreport.com/articles/2822209-watch-kepa-refuse-to-be-subbed-out-and-maurizio-sarri-storm-out-of-league-cup",
              "quote": "There were extraordinary scenes at the end of the Carabao Cup final on Sunday, as Chelsea goalkeeper Kepa Arrizabalaga refused to be substituted by his manager Maurizio Sarri."
            }
          ],
          "prompt": "أي حارس رفض يطلع من الملعب لما طلب المدرب تبديله في نهائي كأس الرابطة 2019؟",
          "options": [
            "كيبا",
            "كورتوا",
            "كاباييرو",
            "إيدرسون"
          ],
          "reasons": [
            "كان ترك تشيلسي قبلها بصيف",
            "هو البديل اللي كان بينزل",
            "حارس الفريق الثاني في نفس النهائي"
          ]
        },
        {
          "key": "lg-crouch",
          "variant": "who-was-it",
          "difficulty": "medium",
          "brief": "Peter Crouch celebrated with the robot dance. (sources in content-sources/football/football-legends/legend-moments.json). Text question, no picture.",
          "subject": [
            "Peter Crouch",
            "2006"
          ],
          "readings": [
            {
              "source": "Bleacher Report",
              "url": "https://bleacherreport.com/articles/896237-50-of-our-all-time-favorite-must-see-goal-celebrations",
              "quote": "They went over so well that Crouchy incorporated \"the robot\" into his goal celebrations in pre-tournament friendlies against Jamaica and Hungary."
            },
            {
              "source": "theScore",
              "url": "https://www.thescore.com/mls/news/1972755",
              "quote": "Peter Crouch and his lanky frame did the robot for the first time against Hungary in 2006, and he reprised the role in another pre-World Cup friendly against Jamaica."
            },
            {
              "source": "FourFourTwo",
              "url": "https://www.fourfourtwo.com/features/the-most-iconic-goal-celebrations",
              "quote": "Peter Crouch has said he first did his robot dance at a house party at David Beckham's house."
            }
          ],
          "prompt": "مين المهاجم الطويل اللي كان يحتفل برقصة الروبوت؟",
          "options": [
            "بيتر كراوتش",
            "يان كولر",
            "لوكا توني",
            "نيكولا زيغيتش"
          ],
          "reasons": [
            "مهاجم طوله 2.02",
            "احتفاله كان يلف يده عند أذنه",
            "مهاجم طوله 2.02"
          ]
        },
        {
          "key": "lg-davids",
          "variant": "who-was-it",
          "difficulty": "medium",
          "brief": "Edgar Davids wore No. 1 as a midfielder at Barnet. (sources in content-sources/football/football-legends/legend-moments.json). Text question, no picture.",
          "subject": [
            "Edgar Davids",
            "Barnet"
          ],
          "readings": [
            {
              "source": "90min",
              "url": "https://www.90min.com/posts/strangest-shirt-numbers-football-history-donnarumma-ronaldo-messi",
              "quote": "While Davids was wearing the number one, there was a goalkeeper wearing the number ten shirt in Italy in the early 2000s."
            },
            {
              "source": "FourFourTwo",
              "url": "https://www.fourfourtwo.com/features/ranked-the-10-worst-squad-number-choices-in-history",
              "quote": "Claiming he was going to \"start a trend\", Davids gave himself the No.1 shirt – yes, really – and proceeded to get sent off three times in the first eight games of the season – still, yes, really."
            }
          ],
          "prompt": "أي لاعب وسط لبس الرقم 1 وهو مدرب ولاعب في نفس الوقت؟",
          "options": [
            "إدغار دافيدز",
            "كلارنس سيدورف",
            "جينارو غاتوزو",
            "رود خوليت"
          ],
          "reasons": [
            "هولندي من نفس الجيل ولاعب وسط",
            "كان مدرب ولاعب مع سيون",
            "كان مدرب ولاعب مع تشيلسي"
          ]
        },
        {
          "key": "lg-klinsmann",
          "variant": "who-was-it",
          "difficulty": "medium",
          "brief": "Jürgen Klinsmann celebrated his Tottenham debut goal with a dive. (sources in content-sources/football/football-legends/legend-moments.json). Text question, no picture.",
          "subject": [
            "Jürgen Klinsmann",
            "Tottenham 1994"
          ],
          "readings": [
            {
              "source": "Sports Illustrated",
              "url": "https://www.si.com/soccer/greatest-goal-celebrations-all-time-ranked",
              "quote": "Scoring on his debut in a 4-3 win over Sheffield Wednesday, Klinsmann celebrated by diving in front of the home supporters."
            },
            {
              "source": "FourFourTwo",
              "url": "https://www.fourfourtwo.com/features/the-most-iconic-goal-celebrations",
              "quote": "After scoring a header for Spurs in a 4-3 win at Hillsborough, Klinsmann threw himself to the ground in a mock dive and his team-mates followed suit in a memorable celebration."
            },
            {
              "source": "Bleacher Report",
              "url": "https://bleacherreport.com/articles/896237-50-of-our-all-time-favorite-must-see-goal-celebrations",
              "quote": "When Jürgen Klinsmann first signed with Tottenham Hotspur in 1994, his reputation as a diver and role in eliminating England from the 1990 World Cup made him a less-than-popular figure in the Premiership."
            }
          ],
          "prompt": "مين الألماني اللي تمسخر على نفسه واحتفل بغطسة على العشب لما راح توتنهام؟",
          "options": [
            "كلينسمان",
            "أوليفر بيرهوف",
            "رودي فولر",
            "توماس هاسلر"
          ],
          "reasons": [
            "مهاجم ألماني من نفس الجيل",
            "مهاجم ألماني من نفس الجيل",
            "نجم ألماني من نفس الجيل"
          ]
        },
        {
          "key": "lg-boot",
          "variant": "who-was-it",
          "difficulty": "medium",
          "brief": "A boot kicked by Ferguson hit David Beckham in the face in 2003. (sources in content-sources/football/football-legends/legend-moments.json). Text question, no picture.",
          "subject": [
            "Alex Ferguson",
            "David Beckham",
            "2003"
          ],
          "readings": [
            {
              "source": "Sports Illustrated",
              "url": "https://www.si.com/soccer/2019/06/21/50-biggest-controversies-football-history",
              "quote": "Nope, Beckham got a face full of boot, instead."
            },
            {
              "source": "Sportskeeda",
              "url": "https://www.sportskeeda.com/football/top-10-infamous-player-manager-clashes-football",
              "quote": "In anger, Ferguson kicked a boot that struck Beckham's face, requiring stitches."
            },
            {
              "source": "GOAL",
              "url": "https://www.goal.com/en/news/ever-banega-run-over-by-his-own-car-the-top-10-bizarre/blt8ae0dfef9c7f7fad",
              "quote": "Millions of female football fans - and just females in general - must have shrieked with horror when they found out Beckham's face had been scarred by a flying boot."
            }
          ],
          "prompt": "فيرغسون عصّب في غرفة الملابس وشات جزمة. جت في وجه مين؟",
          "options": [
            "ديفيد بيكهام",
            "روي كين",
            "رايان غيغز",
            "غاري نيفيل"
          ],
          "reasons": [
            "قائد الفريق نفس الموسم",
            "لعب نفس الموسم",
            "لعب نفس الموسم"
          ]
        },
        {
          "key": "lg-fireworks",
          "variant": "who-was-it",
          "difficulty": "easy",
          "brief": "Mario Balotelli's bathroom was set on fire by fireworks in 2011. (sources in content-sources/football/football-legends/legend-moments.json). Text question, no picture.",
          "subject": [
            "Mario Balotelli",
            "2011"
          ],
          "readings": [
            {
              "source": "FourFourTwo",
              "url": "https://www.fourfourtwo.com/features/iconic-premier-league-photos",
              "quote": "Mario Balotelli arrived in England with a bad boy reputation and lived up to it (fireworks in the bathroom, that kind of thing…)."
            },
            {
              "source": "90min",
              "url": "https://www.90min.com/posts/4226078-9-of-the-weirdest-clauses-inserted-into-football-player-and-coach-contracts",
              "quote": "Wandering into a women's prison because he fancied a look around and allowing friends to set off fireworks in his bathroom were among the many odd behaviours on Mario Balotelli's record when Liverpool spent £16m to bring him back to England in 2014."
            }
          ],
          "prompt": "مين اللاعب اللي اشتعل حمام بيته من ألعاب نارية؟",
          "options": [
            "بالوتيلي",
            "كارلوس تيفيز",
            "أنطونيو كاسانو",
            "جوي بارتون"
          ],
          "reasons": [
            "زميله في سيتي نفس الوقت",
            "زميله في منتخب إيطاليا ومعروف بالجنون",
            "مشاكله كثيرة، بس غير هذي"
          ]
        },
        {
          "key": "lg-totti-selfie",
          "variant": "who-was-it",
          "difficulty": "medium",
          "brief": "Francesco Totti took a selfie with the fans after scoring in the Rome derby. (sources in content-sources/football/football-legends/legend-moments.json). Text question, no picture.",
          "subject": [
            "Francesco Totti",
            "2015"
          ],
          "readings": [
            {
              "source": "AS Roma",
              "url": "https://www.asroma.com/en/news/59866/on-this-day-tottis-derby-selfie-goes-viral",
              "quote": "It’s been six years since Francesco Totti took THAT selfie in front of the Curva Sud."
            },
            {
              "source": "The Local",
              "url": "https://www.thelocal.com/20150112/totti-celebrates-derby-double-with-selfie",
              "quote": "Roma captain Francesco Totti celebrated scoring his first brace of goals this season by taking a 'selfie'."
            },
            {
              "source": "theScore",
              "url": "https://www.thescore.com/mls/news/1972755",
              "quote": "It's the selfie that will live forever. In the midst of chaos, Francesco Totti - who was celebrating his second goal of the day against bitter rivals Lazio - beckoned for his phone and posed in front of Roma's famous Curva Sud."
            }
          ],
          "prompt": "مين سجل في الديربي وطلّع جوال وتصوّر سيلفي مع الجمهور؟",
          "options": [
            "توتي",
            "دي روسي",
            "كلوزه",
            "ديل بييرو"
          ],
          "reasons": [
            "زميله في روما ونفس الديربي",
            "كان في الفريق الثاني، لاتسيو",
            "رمز إيطالي مثله، بس مع يوفنتوس"
          ]
        },
        {
          "key": "lg-zlatan-ad",
          "variant": "who-was-it",
          "difficulty": "hard",
          "brief": "A full-page newspaper ad in Los Angeles announced Zlatan with the words You're welcome. (sources in content-sources/football/football-legends/legend-moments.json). Text question, no picture.",
          "subject": [
            "Zlatan Ibrahimović",
            "LA 2018"
          ],
          "readings": [
            {
              "source": "Sky Sports",
              "url": "https://www.skysports.com/football/news/11667/11301260/zlatan-ibrahimovic-greets-la-galaxy-fans-with-newspaper-advert",
              "quote": "Ibrahimovic, whose distinguished career has seen him win 11 domestic league titles in France, Spain, Italy and the Netherlands, greeted his new supporters by posting the signed message: \"Dear Los Angeles, you're welcome.\""
            },
            {
              "source": "MLSsoccer.com",
              "url": "https://mlssoccer.com/news/zlatan-ibrahimovic-takes-out-full-page-ad-los-angeles-times",
              "quote": "Zlatan Ibrahimovic takes out a full-page ad in Los Angeles Times"
            }
          ],
          "prompt": "مين اللي أعلن وصوله لوس أنجلوس بصفحة كاملة في الجريدة: «عزيزتي لوس أنجلوس، العفو»؟",
          "options": [
            "إبراهيموفيتش",
            "بيكهام",
            "جيرارد",
            "روبي كين"
          ],
          "reasons": [
            "راح لوس أنجلوس قبله بسنين",
            "لعب مع نفس النادي",
            "لعب مع نفس النادي"
          ]
        },
        {
          "key": "lg-seagulls",
          "variant": "who-was-it",
          "difficulty": "medium",
          "brief": "Eric Cantona said the seagulls line after his kung-fu kick. (sources in content-sources/football/football-legends/legend-moments.json). Text question, no picture.",
          "subject": [
            "Eric Cantona",
            "1995"
          ],
          "readings": [
            {
              "source": "FourFourTwo",
              "url": "https://www.fourfourtwo.com/features/what-does-eric-cantonas-seagulls-follow-the-trawler-quote-mean-the-story-behind-the-speech",
              "quote": "What does Cantona's \"seagull\" quote mean?"
            },
            {
              "source": "The Irish Times",
              "url": "https://www.irishtimes.com/sport/soccer/2024/03/27/it-just-came-out-eric-cantona-reveals-inspiration-for-1995-seagulls-comment",
              "quote": "When Eric Cantona said at a 1995 press conference: “When the seagulls follow the trawler, it is because they think sardines will be thrown into the sea,” everyone was left scratching their heads."
            },
            {
              "source": "NZ Herald",
              "url": "https://nzherald.co.nz/sport/football/soccer-pitbull-seeks-new-leash-of-life/QRNIAVUXTJZS33RWMGQ3NNYQSY",
              "quote": "He doesn't quite rival Eric Cantona, who famously said, \"when the seagulls follow the trawler, it's because they think sardines will be thrown into the sea,\" in reference to the interest the English media took in him."
            }
          ],
          "prompt": "مين قال في مؤتمر صحفي جملته الغريبة عن النوارس اللي تلحق قارب الصيد، وطلع؟",
          "options": [
            "إريك كانتونا",
            "جوزيه مورينيو",
            "تييري هنري",
            "دافيد جينولا"
          ],
          "reasons": [
            "ملك المؤتمرات الصحفية، بس الجملة مو له",
            "فرنسي لعب في الدوري الإنجليزي",
            "فرنسي لعب في الدوري الإنجليزي في التسعينات"
          ]
        },
        {
          "key": "lg-ali-dia",
          "variant": "who-was-it",
          "difficulty": "medium",
          "brief": "Southampton signed Ali Dia after a call from someone claiming to be George Weah. (sources in content-sources/football/football-legends/legend-moments.json). Text question, no picture.",
          "subject": [
            "George Weah",
            "Ali Dia",
            "1996"
          ],
          "readings": [
            {
              "source": "Listverse",
              "url": "https://listverse.com/2022/03/29/top-10-weirdest-things-to-have-happened-in-football/",
              "quote": "“Weah” turned out to be Dia’s roommate from his university days."
            },
            {
              "source": "Bleacher Report",
              "url": "https://bleacherreport.com/articles/879337-25-of-the-weirdest-decisions-in-world-football-history",
              "quote": "Weah claimed that Ali Dia was his all-star cousin who had played for Paris Saint-Germain and been capped a number of times for the national team."
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/George_Weah",
              "quote": "In September 2019, Weah attended the National Economic Dialogue (NED), seeking solutions amidst Liberia's economic crisis."
            }
          ],
          "prompt": "لاعب مجهول اسمه علي ضيا انضم لساوثهامبتون بمكالمة كذب. المتصل ادّعى إنه مين؟",
          "options": [
            "جورج ويا",
            "عبيدي بيليه",
            "توني ييبواه",
            "نوانكو كانو"
          ],
          "reasons": [
            "نجم أفريقي من نفس الجيل",
            "نجم أفريقي كان في الدوري الإنجليزي",
            "نجم أفريقي من نفس الفترة"
          ]
        },
        {
          "key": "lg-tunnel",
          "variant": "who-was-it",
          "difficulty": "medium",
          "brief": "Roy Keane and Patrick Vieira clashed in the Highbury tunnel in 2005. (sources in content-sources/football/football-legends/legend-moments.json). Text question, no picture.",
          "subject": [
            "Roy Keane",
            "Patrick Vieira",
            "2005"
          ],
          "readings": [
            {
              "source": "Bleacher Report",
              "url": "https://bleacherreport.com/articles/1887494-15-of-the-most-iconic-moments-in-premier-league-history",
              "quote": "The most famous example of this was in the tunnel at Highbury in 2005, when Keane took offence to some comments Vieira made at Gary Neville."
            },
            {
              "source": "Sky Sports",
              "url": "https://www.skysports.com/football/news/11685/12670372/thirty-years-of-the-premier-league-the-most-memorable-moments",
              "quote": "Roy Keane and Patrick Vieira's Highbury tunnel bust-up - February 2005"
            }
          ],
          "prompt": "في نفق هايبري 2005، روي كين تهاوش مع أي لاعب قبل المباراة؟",
          "options": [
            "باتريك فييرا",
            "أشلي كول",
            "فريدي ليونغبرغ",
            "لورين"
          ],
          "reasons": [
            "لعب نفس المباراة مع أرسنال",
            "لعب نفس المباراة مع أرسنال",
            "لعب نفس المباراة مع أرسنال"
          ]
        },
        {
          "key": "lg-haaland-sr",
          "variant": "who-was-it",
          "difficulty": "medium",
          "brief": "Roy Keane's revenge tackle in 2001 was on Alfie Haaland. (sources in content-sources/football/football-legends/legend-moments.json). Text question, no picture.",
          "subject": [
            "Roy Keane",
            "Alfie Haaland",
            "2001"
          ],
          "readings": [
            {
              "source": "FourFourTwo",
              "url": "https://www.fourfourtwo.com/gallery/50-greatest-footballing-feuds",
              "quote": "The challenge was the culmination of a feud that began in 1997, when Keane tore his cruciate ligament while kicking out at Haaland in a game against Leeds."
            },
            {
              "source": "GOAL",
              "url": "https://www.goal.com/en-gb/news/mythbuster-did-roy-keane-end-alf-inge-haalands-career/fmtobupz9vw21v73ve7ruztcn",
              "quote": "Haaland was ultimately forced to retire due to injury in 2003 – two years later – and when later asked about the last impacting of Keane's challenge, he told the Daily Mail: \"The knee still hurts, that isn’t going to go away."
            }
          ],
          "prompt": "تدخل روي كين الانتقامي المشهور في 2001 كان على لاعب ولده اليوم نجم. مين؟",
          "options": [
            "ألفي هالاند",
            "بيتر شمايكل",
            "داني بليند",
            "باتريك كلويفرت"
          ],
          "reasons": [
            "ولده كاسبر حارس مشهور",
            "ولده دالي لاعب مشهور",
            "ولده جاستن لاعب"
          ]
        },
        {
          "key": "lg-ronaldinho-ovation",
          "variant": "who-was-it",
          "difficulty": "easy",
          "brief": "Ronaldinho got a standing ovation at the Bernabéu in 2005. (sources in content-sources/football/football-legends/legend-moments.json). Text question, no picture.",
          "subject": [
            "Ronaldinho",
            "Real Madrid 2005"
          ],
          "readings": [
            {
              "source": "Sky Sport Italia (Italian)",
              "url": "https://sport.sky.it/calcio/2021/11/19/giocatori-standing-ovation-santiago-bernabeu",
              "quote": "Ronaldinho, 16 anni fa la standing ovation del Bernabeu."
            },
            {
              "source": "FC Barcelona",
              "url": "https://fcbarcelona.com/en/news/1147476/on-this-day-standing-ovation-for-ronaldinho-at-santiago-bernabeu",
              "quote": "19th November 2005: Barça beat Real Madrid 0-3 in La Liga at the Santiago Bernabéu with two goals from Ronaldinho and another from Eto’o, after which the Madrid crowd gave Ronaldinho a standing ovation for his fantastic performance."
            },
            {
              "source": "GOAL",
              "url": "https://www.goal.com/en-gb/lists/cristiano-ronaldo-ronaldinho--12-players-that-brought-opposition-fans-to-their-feet/v2tnhugnhfx81l0g810ih6jel",
              "quote": "It takes something truly special for a Barcelona player to earn a standing ovation at the Bernabeu. But Ronaldinho was one of a kind, his talent on the field matched with an infectious joy that made the Brazilian one of the most lovable stars in the game."
            }
          ],
          "prompt": "أي لاعب من برشلونة وقف له جمهور ريال مدريد وصفق في 2005؟",
          "options": [
            "رونالدينيو",
            "صامويل إيتو",
            "ديكو",
            "تشافي"
          ],
          "reasons": [
            "سجل في نفس المباراة",
            "لعب نفس المباراة مع برشلونة",
            "لعب نفس المباراة مع برشلونة"
          ]
        },
        {
          "key": "lg-wall",
          "variant": "who-was-it",
          "difficulty": "hard",
          "brief": "Martín Palermo broke his leg celebrating when a wall fell on him. (sources in content-sources/football/football-legends/legend-moments.json). Text question, no picture.",
          "subject": [
            "Martín Palermo"
          ],
          "readings": [
            {
              "source": "Villarreal CF",
              "url": "https://villarrealcf.es/en/martin-palermo-the-signing-that-sent-shockwaves-around-the-football-world/",
              "quote": "Palermo approached the visiting fans to celebrate the goal with them, but a small wall gave way and collapsed on him."
            },
            {
              "source": "FourFourTwo",
              "url": "https://www.fourfourtwo.com/features/footballers-who-suffered-ridiculous-injuries",
              "quote": "After scoring in a Copa del Rey clash against Levante, Palermo celebrated by standing on a small concrete wall, but it collapsed under the weight of his team's fans, leaving him with a fractured tibia and fibula in his left leg."
            },
            {
              "source": "Sports Illustrated",
              "url": "https://www.si.com/soccer/2012/02/22/spain-bizarre-injuries",
              "quote": "Palermo ran to the fans to celebrate, while they ran to the front of the stand to celebrate back. The concrete wall gave way and a combination of bricks, mortar and supporters came crashing down on the striker's leg."
            }
          ],
          "prompt": "مين احتفل مع الجمهور في إسبانيا وطاح عليه جدار وكسر رجله؟",
          "options": [
            "مارتن باليرمو",
            "هيرنان كريسبو",
            "دييغو ميليتو",
            "كلاوديو لوبيز"
          ],
          "reasons": [
            "مهاجم أرجنتيني من نفس الجيل",
            "مهاجم أرجنتيني لعب في إسبانيا",
            "مهاجم أرجنتيني لعب في إسبانيا"
          ]
        },
        {
          "key": "lg-canizares",
          "variant": "who-was-it",
          "difficulty": "medium",
          "brief": "Santiago Cañizares missed the 2002 World Cup after dropping an aftershave bottle on his foot. (sources in content-sources/football/football-legends/legend-moments.json). Text question, no picture.",
          "subject": [
            "Santiago Cañizares",
            "2002"
          ],
          "readings": [
            {
              "source": "Bleacher Report",
              "url": "https://bleacherreport.com/articles/2332070-robin-van-persie-and-10-freak-football-injuries",
              "quote": "At a pre-tournament training camp in Jerez, Canizares was shaving in his hotel room when he dropped a bottle of aftershave in his sink, shattering it in the process."
            },
            {
              "source": "Sportskeeda",
              "url": "https://www.sportskeeda.com/football/10-weirdest-injuries-football",
              "quote": "At the training base in Jerez prior to the quadrennial competition, Canizares accidentally smashed a bottle of aftershave resulting in a shard of glass penetrating his flesh and severing a tendon in his right foot."
            }
          ],
          "prompt": "مين الحارس اللي طاحت قزازة عطر على رجله وراح عليه مونديال 2002؟",
          "options": [
            "كانيزاريس",
            "كاسياس",
            "بيبي رينا",
            "أوليفر كان"
          ],
          "reasons": [
            "هو اللي لعب بداله",
            "حارس إسباني من جيل بعده",
            "حارس نفس البطولة، بس ألماني"
          ]
        },
        {
          "key": "lg-dj",
          "variant": "who-was-it",
          "difficulty": "hard",
          "brief": "Gaizka Mendieta became a DJ after football. (sources in content-sources/football/football-legends/legend-moments.json). Text question, no picture.",
          "subject": [
            "Gaizka Mendieta"
          ],
          "readings": [
            {
              "source": "Soccer News",
              "url": "https://www.soccernews.com/top-10-players-with-weirdest-careers-after-football/338561/",
              "quote": "His love for football went hand in hand with his love for music and Mendieta himself admitted he used to secretly do his DJ dream after matches."
            },
            {
              "source": "FourFourTwo",
              "url": "https://fourfourtwo.com/features/players-who-had-unusual-jobs-after-football",
              "quote": "Gaizka Mendieta was a two-time Champions League runner-up at Real Madrid and Djibril Cisse won the thing with Liverpool – and both of them went on to another kind of glamour after retiring from the game: DJ-ing."
            }
          ],
          "prompt": "أي نجم إسباني صار DJ بعد الكورة؟",
          "options": [
            "ميندييتا",
            "خوان كارلوس فاليرون",
            "روبن باراخا",
            "خوسيبا إتشيبيريا"
          ],
          "reasons": [
            "صانع لعب إسباني من نفس الجيل",
            "زميله في فالنسيا",
            "جناح إسباني من نفس الجيل"
          ]
        },
        {
          "key": "lg-bendtner",
          "variant": "who-was-it",
          "difficulty": "medium",
          "brief": "Nicklas Bendtner changed his number to 52 at Arsenal. (sources in content-sources/football/football-legends/legend-moments.json). Text question, no picture.",
          "subject": [
            "Nicklas Bendtner"
          ],
          "readings": [
            {
              "source": "FourFourTwo",
              "url": "https://www.fourfourtwo.com/features/the-most-iconic-player-to-wear-every-shirt-number",
              "quote": "Nicklas Bendtner did have the No.26 for Arsenal, actually, before doubling it to steal the No.52."
            },
            {
              "source": "90min",
              "url": "https://www.90min.com/posts/the-strangest-squad-numbers-in-premier-league-history",
              "quote": "After being allocated the number 26 for Arsenal ahead of the 2009/10 season, Nicklas Bendtner changed his number to 52."
            },
            {
              "source": "ESPN",
              "url": "https://africa.espn.com/football/story/_/id/37613741/what-inspires-soccer-players-strange-squad-numbers-clairvoyants-michael-jordan-basic-arithmetic",
              "quote": "Right before the start of the 2009-10 season, Arsenal striker Bendtner decided to double his squad number up from No.26 to No.52."
            }
          ],
          "prompt": "مين مهاجم أرسنال اللي غيّر رقمه من 26 إلى 52؟",
          "options": [
            "بيندتنر",
            "أديبايور",
            "فان بيرسي",
            "والكوت"
          ],
          "reasons": [
            "زميله في هجوم أرسنال، ورقمه 25",
            "زميله في هجوم أرسنال، ورقمه 11",
            "زميله في أرسنال، ورقمه 14"
          ]
        },
        {
          "key": "lg-barthez-race",
          "variant": "who-was-it",
          "difficulty": "medium",
          "brief": "Fabien Barthez became a racing driver after football. (sources in content-sources/football/football-legends/legend-moments.json). Text question, no picture.",
          "subject": [
            "Fabien Barthez"
          ],
          "readings": [
            {
              "source": "WhatCulture",
              "url": "https://whatculture.com/sport/15-footballers-with-bizarre-side-jobs",
              "quote": "The iconic World Cup winning goalkeeper Fabian Barthez swopped his goalie gloves for the steering wheel upon retirement in 2007, taking up a career in motor-racing."
            },
            {
              "source": "FourFourTwo",
              "url": "https://fourfourtwo.com/features/players-who-had-unusual-jobs-after-football",
              "quote": "Fabien Barthez was always a bit crazy (as all good goalkeepers should be), so it was no great surprise to see him pursue a career in the adrenaline-fuelled world of motorsport."
            },
            {
              "source": "nss sports",
              "url": "https://www.nss-sports.com/en/lifestyle/31923/che-lavoro-fanno-i-calciatori-quando-smettono",
              "quote": "In 2014, he took part in the 24 Hours of Le Mans for the first time and in 2016, together with Olivier Panis, he founded the Panis Barthez Competition team to race on the famous French circuit."
            }
          ],
          "prompt": "أي حارس عالمي صار سائق سباقات بعد ما اعتزل؟",
          "options": [
            "فابيان بارتيز",
            "أوليفر كان",
            "بيتر شمايكل",
            "إدوين فان دير سار"
          ],
          "reasons": [
            "اعتزل وصار في الإدارة والإعلام",
            "اعتزل وطلع في التلفزيون",
            "اعتزل وصار إداري في أياكس"
          ]
        },
        {
          "key": "lg-wiese",
          "variant": "who-was-it",
          "difficulty": "medium",
          "brief": "Goalkeeper Tim Wiese became a WWE wrestler. (sources in content-sources/football/football-legends/legend-moments.json). Text question, no picture.",
          "subject": [
            "Tim Wiese"
          ],
          "readings": [
            {
              "source": "Late Tackle",
              "url": "https://latetacklemagazine.com/?p=2008",
              "quote": "Another former pro who has played on the biggest stage of football took up wrestling, as German goalkeeper Tim Wiese took to throwing people instead of balls."
            },
            {
              "source": "ShortList",
              "url": "https://shortlist.com/news/footballers-unusual-jobs-emile-heskey-george-weah-pat-nevin",
              "quote": "There was a reward in store, though, as Wiese was handed a contract by WWE and made his official professional wrestling debut in 2016, not looking one bit out of place."
            },
            {
              "source": "Soccer News",
              "url": "https://www.soccernews.com/top-10-players-with-weirdest-careers-after-football/338561/",
              "quote": "Wiese’s first wrestling appearance came as a guest timekeeper at a WWE live event in Frankfurt, whereas the former goalkeeper made his WWE debut in Munich last year when he teamed up with the likes of Sheamus and Cesaro to defeat The Shining Stars and Bo Dallas."
            }
          ],
          "prompt": "أي حارس ألماني ضخّم جسمه وصار مصارع WWE؟",
          "options": [
            "تيم فيزه",
            "ينز ليمان",
            "رومان فايدنفيلر",
            "رينيه أدلر"
          ],
          "reasons": [
            "حارس ألمانيا قبله",
            "حارس ألماني من نفس الجيل",
            "حارس ألماني من نفس الجيل"
          ]
        },
        {
          "key": "lg-cantona-actor",
          "variant": "who-was-it",
          "difficulty": "easy",
          "brief": "Eric Cantona became an actor after football. (sources in content-sources/football/football-legends/legend-moments.json). Text question, no picture.",
          "subject": [
            "Eric Cantona"
          ],
          "readings": [
            {
              "source": "FourFourTwo",
              "url": "https://fourfourtwo.com/features/players-who-had-unusual-jobs-after-football",
              "quote": "A fair few footballers have gone into acting, and Eric Cantona, Vinnie Jones and Frank Leboeuf are three of the most notable."
            },
            {
              "source": "Bleacher Report",
              "url": "https://bleacherreport.com/articles/1035594-25-footballers-who-are-known-for-something-beyond-their-soccer-careers",
              "quote": "After being perhaps the most flamboyant footballer of the 1990s, Eric Cantona has made a name for himself as an actor, model and politician (well, almost)."
            }
          ],
          "prompt": "أي نجم من مانشستر يونايتد صار ممثل سينما بعد الكورة؟",
          "options": [
            "إريك كانتونا",
            "لويس ساها",
            "دوايت يورك",
            "آندي كول"
          ],
          "reasons": [
            "فرنسي لعب مع نفس النادي",
            "نجم هجوم نفس النادي",
            "نجم هجوم نفس النادي"
          ]
        },
        {
          "key": "lg-president",
          "variant": "who-was-it",
          "difficulty": "easy",
          "brief": "George Weah became president of Liberia. (sources in content-sources/football/football-legends/legend-moments.json). Text question, no picture.",
          "subject": [
            "George Weah"
          ],
          "readings": [
            {
              "source": "Sky Sport Italia (Italian)",
              "url": "https://sport.sky.it/calcio/serie-a/2018/09/08/accadde-oggi-gol-weah-milan-verona",
              "quote": "Oggi è il presidente della Liberia, ma 22 anni fa George Weah era centravanti del Milan e Pallone d’oro in carica."
            },
            {
              "source": "nss sports",
              "url": "https://www.nss-sports.com/en/lifestyle/31923/che-lavoro-fanno-i-calciatori-quando-smettono",
              "quote": "Former Ballon d'Or George Weah, on the other hand, decided to enter politics and become president of his home country Liberia in 2018."
            },
            {
              "source": "ShortList",
              "url": "https://shortlist.com/news/footballers-unusual-jobs-emile-heskey-george-weah-pat-nevin",
              "quote": "Weah was elected president of the West African country in January 2018, and the sight of him on official state visits will take some getting used to."
            }
          ],
          "prompt": "أي فايز بالكرة الذهبية صار رئيس دولة؟",
          "options": [
            "جورج ويا",
            "أندريه شيفتشينكو",
            "لوثار ماتيوس",
            "أوليغ بلوخين"
          ],
          "reasons": [
            "دخل السياسة في أوكرانيا وما صار رئيس",
            "فاز بها في 1990 وصار مدرب",
            "فاز بالكرة الذهبية ودخل البرلمان بس"
          ]
        },
        {
          "key": "lg-figo-pig",
          "variant": "what-happened",
          "difficulty": "easy",
          "brief": "Barcelona fans threw a pig's head at Luís Figo in 2002. (sources in content-sources/football/football-legends/legend-moments.json). Text question, no picture.",
          "subject": [
            "Luís Figo",
            "2002"
          ],
          "readings": [
            {
              "source": "FourFourTwo",
              "url": "https://www.fourfourtwo.com/news/pigs-head-car-door-sex-toy-9-weird-things-thrown-football-pitches",
              "quote": "Arguably the most famous instance of such an occurrence came in 2002 when Barcelona supporters lobbed a pig's head towards Luis Figo."
            },
            {
              "source": "Sky Sports",
              "url": "https://www.skysports.com/football/news/11828/10070994/el-clasico-moments-figos-pig-head",
              "quote": "El Clasico moments: Luis Figo's return to the Nou Camp and the pig's head"
            }
          ],
          "prompt": "وش رمى جمهور برشلونة على فيغو بقميص ريال مدريد في كلاسيكو 2002؟",
          "options": [
            "راس خنزير",
            "ديك ميت",
            "قطة",
            "دمية بقميصه"
          ],
          "reasons": [
            "من الأشياء الغريبة اللي ترميها الجماهير",
            "حيوان برضه، بس اللي انرمى غيره",
            "طريقة مشهورة للاحتجاج على اللاعبين"
          ]
        },
        {
          "key": "lg-mourinho-vilanova",
          "variant": "what-happened",
          "difficulty": "medium",
          "brief": "José Mourinho poked Tito Vilanova in the eye in 2011. (sources in content-sources/football/football-legends/legend-moments.json). Text question, no picture.",
          "subject": [
            "José Mourinho",
            "Tito Vilanova",
            "2011"
          ],
          "readings": [
            {
              "source": "The42",
              "url": "https://the42.ie/mourinho-sorry-for-poking-new-barca-boss-vilanova-in-the-eye-551428-Aug2012",
              "quote": "Email “Mourinho sorry for poking new Barca boss Vilanova in the eye”."
            },
            {
              "source": "FourFourTwo",
              "url": "https://www.fourfourtwo.com/news/vilanova-and-mourinho-set-go-eye-eye",
              "quote": "Tito Vilanova was still Pep Guardiola's Barcelona assistant when he hit the headlines last August after Real Madrid coach Jose Mourinho jabbed him in the eye during a touchline scuffle in the Spanish Super Cup."
            }
          ],
          "prompt": "وش سوّى مورينيو بمساعد غوارديولا في هوشة الكلاسيكو 2011؟",
          "options": [
            "دخّل إصبعه في عينه",
            "رش عليه موية",
            "سحبه من ربطة عنقه",
            "داس على رجله"
          ],
          "reasons": [
            "تصير في هوشات الدكة، بس مو هنا",
            "تصير في هوشات المدربين",
            "فيلانوفا رد عليه بدفة في راسه"
          ]
        },
        {
          "key": "lg-messi-napkin",
          "variant": "what-happened",
          "difficulty": "easy",
          "brief": "Messi's first agreement with Barcelona was written on a napkin. (sources in content-sources/football/football-legends/legend-moments.json). Text question, no picture.",
          "subject": [
            "Lionel Messi",
            "Barcelona"
          ],
          "readings": [
            {
              "source": "NBC Sports",
              "url": "https://www.nbcsports.com/soccer/news/lionel-messi-was-signed-by-barcelona-on-a-napkin",
              "quote": "Cool story out of Spain today where Sid Lowe of The Guardian reports that Lionel Messi was first signed by Barcelona on a napkin."
            },
            {
              "source": "Sportskeeda",
              "url": "https://www.sportskeeda.com/football/football-10-facts-about-lionel-messi-that-you-did-not-know",
              "quote": "#2 It was a piece of napkin that started Lionel Messi\\'s career at Barcelona"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Lionel_Messi",
              "quote": "On 14 December, an ultimatum was issued for Barcelona to prove their commitment, and Rexach, with no other paper at hand, wrote a contract on a paper napkin. In February 2001, Messi's family relocated to Barcelona, where they moved into an apartment near the club's stadium, Camp Nou."
            }
          ],
          "prompt": "على وش انكتب أول اتفاق بين برشلونة وميسي وهو طفل؟",
          "options": [
            "منديل",
            "ظهر فاتورة",
            "تذكرة مباراة",
            "كرت أعمال"
          ],
          "reasons": [
            "ورقة قريبة في أي مطعم",
            "شي يلقونه في نادي",
            "الوكيل كان موجود وقتها"
          ]
        },
        {
          "key": "lg-mourinho-basket",
          "variant": "what-happened",
          "difficulty": "medium",
          "brief": "Mourinho says he hid in a laundry basket during a ban in 2005. (sources in content-sources/football/football-legends/legend-moments.json). Text question, no picture.",
          "subject": [
            "José Mourinho",
            "Chelsea 2005"
          ],
          "readings": [
            {
              "source": "Sky Sports",
              "url": "https://www.skysports.com/football/news/11095/11612678/jose-mourinho-explains-how-he-hid-in-laundry-basket-to-escape-ban-while-at-chelsea",
              "quote": "Jose Mourinho has finally admitted he once got round a two-match ban by hiding in a laundry basket so he could give a Chelsea team talk."
            },
            {
              "source": "Planet Football",
              "url": "https://www.planetfootball.com/nostalgia/jose-mourinho-chelsea-v-bayern-munich-and-that-laundry-basket",
              "quote": "Football has made us all do strange things, but we’re not sure it has ever been weirder than the time Jose Mourinho travelled to a Champions League quarter-final in a laundry basket."
            }
          ],
          "prompt": "مورينيو قال إنه كان موقوف وتخبّى عشان يدخل على لاعبين تشيلسي. وين؟",
          "options": [
            "سلة الغسيل",
            "صندوق سيارة المعدات",
            "تحت طاولة المساج",
            "شنطة الكور"
          ],
          "reasons": [
            "قريبة من الحكاية، بس مو هي",
            "موجودة في كل غرفة ملابس",
            "مع عامل الملابس برضه"
          ]
        },
        {
          "key": "lg-baggio-refuse",
          "variant": "what-happened",
          "difficulty": "hard",
          "brief": "Baggio, then at Juventus, refused to take a penalty against Fiorentina. (sources in content-sources/football/football-legends/legend-moments.json). Text question, no picture.",
          "subject": [
            "Roberto Baggio",
            "Fiorentina 1991"
          ],
          "readings": [
            {
              "source": "These Football Times",
              "url": "https://thesefootballtimes.co/2015/07/27/in-celebration-of-roberto-baggio/",
              "quote": "A key moment in the game came when Baggio earned his side a penalty, but then refused to take it."
            },
            {
              "source": "The Gentleman Ultra",
              "url": "https://gentlemanultra.com/2021/04/06/fiorentina-juventus-and-the-penalty-roberto-baggio-refused-to-take/",
              "quote": "Fiorentina, Juventus and the penalty Roberto Baggio refused to take"
            },
            {
              "source": "Forza Italian Football",
              "url": "https://forzaitalianfootball.com/2015/04/when-roberto-baggio-returned-to-fiorentina-with-juventus/",
              "quote": "However, despite being a penalty kick specialist, he refused to take the spot-kick. His refusal came as Baggio believed his former teammate knew him so well, he would almost certainly stop his shot."
            }
          ],
          "prompt": "باجيو انتقل ليوفنتوس ورجع يلعب ضد فيورنتينا، فريقه القديم. وش سوّى لما جت ضربة جزاء؟",
          "options": [
            "رفض يسددها",
            "سجلها وما احتفل",
            "سددها برا متعمد",
            "سجلها وبكى"
          ],
          "reasons": [
            "كثير نجوم يسوونها ضد فريقهم القديم",
            "ما سددها أصلًا، وزميله ضيّعها",
            "بكى أهل فلورنسا لما راح، مو هنا"
          ]
        },
        {
          "key": "lg-messi-shirt",
          "variant": "what-happened",
          "difficulty": "easy",
          "brief": "Messi held up his shirt to the Bernabéu after a late winner in 2017. (sources in content-sources/football/football-legends/legend-moments.json). Text question, no picture.",
          "subject": [
            "Lionel Messi",
            "Real Madrid 2017"
          ],
          "readings": [
            {
              "source": "Sports Illustrated",
              "url": "https://www.si.com/soccer/greatest-goal-celebrations-all-time-ranked",
              "quote": "Having just scored a late winner during a 3-2 victory at the Santiago Bernabéu, Messi removed his shirt and held it up to the crowd, his name and number glaring at the furious Madrid faithful."
            },
            {
              "source": "The Irish Times",
              "url": "https://www.irishtimes.com/sport/soccer/el-clasico-had-everything-and-messi-is-everything-1.3059565",
              "quote": "Navas couldn’t reach it. 91.47, the clock read, 91.53 by the time Messi was there holding his shirt before the stand."
            },
            {
              "source": "GOAL",
              "url": "https://www.goal.com/en/news/lionel-messi-celebration-vs-real-madrid-barcelona-clasico-jersey-/blt2e72ff6807bbfa1b",
              "quote": "Nabil Fekir copied the shirt celebration a few months after Messi did it in 2017 when he held his jersey aloft after scoring for Lyon in a derby match against St Etienne."
            }
          ],
          "prompt": "وش سوّى ميسي قدام جمهور ريال مدريد بعد هدف الفوز القاتل في 2017؟",
          "options": [
            "رفع قميصه لهم",
            "حط يده ورا أذنه",
            "سكّتهم بإصبعه",
            "جلس على الكرة"
          ],
          "reasons": [
            "احتفال مشهور له في وقت ثاني",
            "احتفال راؤول المشهور في ملعب برشلونة",
            "ما سواها هناك"
          ]
        },
        {
          "key": "lg-rio-tv",
          "variant": "what-happened",
          "difficulty": "hard",
          "brief": "Rio Ferdinand injured his knee by watching TV with his foot on a coffee table. (sources in content-sources/football/football-legends/legend-moments.json). Text question, no picture.",
          "subject": [
            "Rio Ferdinand"
          ],
          "readings": [
            {
              "source": "GOAL",
              "url": "https://www.goal.com/en/news/ever-banega-run-over-by-his-own-car-the-top-10-bizarre/blt8ae0dfef9c7f7fad",
              "quote": "Ferdinand, while still at Leeds United in 2001, was lounging at home watching TV with his feet up on the coffee table."
            },
            {
              "source": "FourFourTwo",
              "url": "https://www.fourfourtwo.com/features/footballers-who-suffered-ridiculous-injuries",
              "quote": "But during his time at Elland Road, Ferdinand was out for several weeks with a strained tendon in his knee after watching television in one position for too long and trying to reach the phone with his foot."
            }
          ],
          "prompt": "كيف أصاب ريو فيرديناند ركبته وهو في ليدز؟",
          "options": [
            "رجله على الطاولة وهو يتابع التلفزيون",
            "طاح من درج الطيارة",
            "ركل باب غرفة الملابس",
            "كان يلعب مع كلبه"
          ],
          "reasons": [
            "إصابة سفر محتملة",
            "لاعبين ثانيين سووها",
            "إصابة بيت مشهورة لغيره"
          ]
        },
        {
          "key": "lg-banega",
          "variant": "what-happened",
          "difficulty": "medium",
          "brief": "Éver Banega was run over by his own car at a petrol station. (sources in content-sources/football/football-legends/legend-moments.json). Text question, no picture.",
          "subject": [
            "Éver Banega",
            "2012"
          ],
          "readings": [
            {
              "source": "Bleacher Report",
              "url": "https://bleacherreport.com/articles/1288848-20-most-embarrassing-injuries-in-world-football-history",
              "quote": "From the Spanish league and Valencia, Ever Banega hit the headlines when he stopped at a gas station to fill his car up."
            },
            {
              "source": "Sportskeeda",
              "url": "https://www.sportskeeda.com/football/10-weirdest-injuries-football",
              "quote": "“The player Ever Banega has suffered an accident with his own car after training on Sunday when he received a trauma to his left leg that caused a fracture to his tibia and the perone bones.” – Valencia’s official statement."
            },
            {
              "source": "Planet Football",
              "url": "https://www.planetfootball.com/lists-and-rankings/salad-cream-dog-pss-drills-tricycles-13-strangest-injuries",
              "quote": "Banega’s story of being run over by his own car doesn’t quite live up to Brian Harvey’s, but the then-Valencia midfielder missed six months in 2012 after failing to put on the handbrake when filling up at a petrol station, with his car rolling back and trapping his leg against the curb."
            }
          ],
          "prompt": "وش اللي صار لبانيغا في محطة البنزين وكسر رجله؟",
          "options": [
            "سيارته مشت عليه",
            "انفجر الكفر",
            "طاح عليه الخرطوم",
            "تزحلق بالبنزين"
          ],
          "reasons": [
            "ممكنة في أي محطة",
            "ممكنة في أي محطة",
            "ممكنة، بس مو اللي صار"
          ]
        },
        {
          "key": "lg-asensio",
          "variant": "what-happened",
          "difficulty": "medium",
          "brief": "Marco Asensio missed a match because of a pimple from shaving his legs. (sources in content-sources/football/football-legends/legend-moments.json). Text question, no picture.",
          "subject": [
            "Marco Asensio",
            "2017"
          ],
          "readings": [
            {
              "source": "The Irish Times",
              "url": "https://www.irishtimes.com/sport/soccer/champions-league/marco-asensio-left-scarlet-as-pimple-rules-him-out-of-madrid-game-1.3219650",
              "quote": "Marco Asensio will miss Real Madrid’s Champions League opener on Wednesday night due to an infection caused by shaving his legs."
            },
            {
              "source": "Sky Sports",
              "url": "https://www.skysports.com/football/news/11065/11034691/real-madrids-marco-asensio-misses-european-tie-with-infected-pimple",
              "quote": "Marco Asensio missed the club's opening Champions League group game against APOEL Nicosia with an infected pimple - reportedly as a result of shaving his legs."
            },
            {
              "source": "FourFourTwo",
              "url": "https://www.fourfourtwo.com/features/footballers-who-suffered-ridiculous-injuries",
              "quote": "Marco Asensio missed Real Madrid's Champions League clash against APOEL in September 2017 with an infected pimple after shaving his legs with an epilator."
            }
          ],
          "prompt": "ليش غاب أسينسيو عن مباراة لريال مدريد في دوري الأبطال 2017؟",
          "options": [
            "حبة من حلاقة رجوله",
            "نام عن الباص",
            "لدغته نحلة",
            "تسمم من السوشي"
          ],
          "reasons": [
            "عذر لاعبين ثانيين",
            "غريبة مثلها، بس مو هي",
            "عذر معروف للغياب"
          ]
        },
        {
          "key": "lg-toure-last",
          "variant": "what-happened",
          "difficulty": "hard",
          "brief": "Kolo Touré missed the restart because he insisted on leaving the dressing room last. (sources in content-sources/football/football-legends/legend-moments.json). Text question, no picture.",
          "subject": [
            "Kolo Touré",
            "2009"
          ],
          "readings": [
            {
              "source": "GOAL",
              "url": "https://www.goal.com/en/lists/footballs-famous-superstitions-terrys-toilet-trick-kissing/srzewxt4svm313jlvgsgwg561",
              "quote": "As Toure waited for Gallas, Arsenal began the second half with nine men."
            },
            {
              "source": "GiveMeSport",
              "url": "https://www.givemesport.com/1557909-10-of-the-most-ridiculous-superstitions-in-football-featuring-cristiano-ronaldo-john-terry-and-pele",
              "quote": "But Toure refused to come out before Gallas and the game resumed without either of them, leaving Arsenal down to nine men."
            },
            {
              "source": "Bleacher Report",
              "url": "https://bleacherreport.com/articles/1462008-10-most-ridiculous-superstitions-in-world-football",
              "quote": "With Toure’s then central-defensive partner William Gallas receiving half-time treatment on an injury, Toure refused to come out before Gallas and the game restarted without them."
            }
          ],
          "prompt": "كولو توريه تأخر عن بداية الشوط الثاني في مباراة لأرسنال. ليش؟",
          "options": [
            "لازم يطلع آخر واحد",
            "ضيّع جزمته",
            "كان يتعالج",
            "نسي رقمه الجديد"
          ],
          "reasons": [
            "ممكنة، بس مو السبب",
            "زميله غالاس هو اللي كان يتعالج",
            "ما غيّر رقمه وقتها"
          ]
        },
        {
          "key": "lg-schwarz-space",
          "variant": "what-happened",
          "difficulty": "hard",
          "brief": "Stefan Schwarz's Sunderland contract banned space travel. (sources in content-sources/football/football-legends/legend-moments.json). Text question, no picture.",
          "subject": [
            "Stefan Schwarz",
            "Sunderland 1999"
          ],
          "readings": [
            {
              "source": "Balls.ie",
              "url": "https://balls.ie/football/the-maddest-contract-clauses-in-football-487783",
              "quote": "In 1999, Swedish international Stefan Schwarz had dreams of flying into space."
            },
            {
              "source": "WhatCulture",
              "url": "https://whatculture.com/sport/10-insanely-weird-football-contract-clauses",
              "quote": "Schwarz had expressed a desire to be one of the first to sign up for commercial flights to space."
            },
            {
              "source": "GiveMeSport",
              "url": "https://www.givemesport.com/1571108-ten-of-the-most-bizarre-contract-clauses-in-football-history",
              "quote": "When Schwarz signed for Sunderland from Valencia in 1999, he was considering signing up for one of the first commercial flights to space."
            }
          ],
          "prompt": "سندرلاند حط في عقد السويدي ستيفان شفارتز بند يمنعه من شي. وش هو؟",
          "options": [
            "السفر للفضاء",
            "القفز بالمظلة",
            "ركوب الدراجات النارية",
            "التزلج"
          ],
          "reasons": [
            "بند مشهور في عقود ثانية",
            "بند مشهور في عقود الرياضيين",
            "بند في عقد النرويجي بيورنيبي مع ليفربول"
          ]
        },
        {
          "key": "lg-bergkamp-fly",
          "variant": "what-happened",
          "difficulty": "medium",
          "brief": "Dennis Bergkamp did not fly, and it was in his Arsenal contract. (sources in content-sources/football/football-legends/legend-moments.json). Text question, no picture.",
          "subject": [
            "Dennis Bergkamp",
            "Arsenal"
          ],
          "readings": [
            {
              "source": "CF Montréal",
              "url": "https://en.cfmontreal.com/news/famous-nicknames-second-part",
              "quote": "Dennis Bergkamp “The Non-Flying Dutchman”"
            },
            {
              "source": "Balls.ie",
              "url": "https://balls.ie/football/the-maddest-contract-clauses-in-football-487783",
              "quote": "One of the more well publicised clauses, Arsenal legend Bergkamp wasn't willing to get on a plane."
            },
            {
              "source": "GiveMeSport",
              "url": "https://www.givemesport.com/1571108-ten-of-the-most-bizarre-contract-clauses-in-football-history",
              "quote": "Bergkamp made sure he wasn’t required to travel on trips where the club needed to take a flight, meaning he missed many European away matches."
            }
          ],
          "prompt": "وش اللي رفض بيركامب يسويه مع أرسنال طول سنينه؟",
          "options": [
            "يركب طيارة",
            "يسدد ضربات الجزاء",
            "ينزل احتياط",
            "يعطي مقابلات"
          ],
          "reasons": [
            "سدد كم وحدة معهم",
            "نزل احتياط كثير آخر سنينه",
            "كان يطلع في المقابلات عادي"
          ]
        },
        {
          "key": "lg-ronaldinho-jail",
          "variant": "what-happened",
          "difficulty": "medium",
          "brief": "Ronaldinho won a prison football tournament in Paraguay and the prize was a pig. (sources in content-sources/football/football-legends/legend-moments.json). Text question, no picture.",
          "subject": [
            "Ronaldinho",
            "Paraguay 2020"
          ],
          "readings": [
            {
              "source": "The Daily Star",
              "url": "https://www.thedailystar.net/node/1881079",
              "quote": "The prize was one worthy of champions as well: a 16kg pig to the winner."
            },
            {
              "source": "Football España",
              "url": "https://www.football-espana.net/2020/03/13/former-barcelona-star-ronaldinho-in-prison-football-tournament-to-win-suckling-pig",
              "quote": "Former Barcelona star Ronaldinho is set to play in a prison football tournament in Paraguay for the chance to win a 16kg suckling pig."
            },
            {
              "source": "The Irish Times",
              "url": "https://www.irishtimes.com/sport/soccer/ronaldinho-showcases-old-samba-magic-in-a-paraguayan-prison-1.4205102",
              "quote": "Others said he was asked to play under the stipulation that he would not be allowed to score in the tournament, in which the trophy was a 16kg roast pig."
            }
          ],
          "prompt": "رونالدينيو فاز ببطولة كورة وهو في السجن في باراغواي. وش كانت الجائزة؟",
          "options": [
            "خنزير",
            "كرتون سجاير",
            "تلفزيون",
            "خروف"
          ],
          "reasons": [
            "عملة السجون المشهورة",
            "جائزة منطقية",
            "أقرب شي للجائزة الأصلية"
          ]
        },
        {
          "key": "lg-zamorano",
          "variant": "what-happened",
          "difficulty": "medium",
          "brief": "Iván Zamorano put a plus sign between 1 and 8 after giving up the No. 9. (sources in content-sources/football/football-legends/legend-moments.json). Text question, no picture.",
          "subject": [
            "Iván Zamorano",
            "Inter 1998"
          ],
          "readings": [
            {
              "source": "Sportskeeda",
              "url": "https://www.sportskeeda.com/football/the-strangest-kit-numbers-football-history",
              "quote": "This meant that Zamorano lost his shirt, but after refusing to wear any other number he elected for 1+8."
            },
            {
              "source": "90min",
              "url": "https://www.90min.com/posts/strangest-shirt-numbers-football-history-donnarumma-ronaldo-messi",
              "quote": "As Zamorano didn't want to not be number nine, he chose 18 and had a plus sign put in the middle to make nine."
            }
          ],
          "prompt": "زامورانو تنازل عن الرقم 9 في إنتر. كيف احتفظ فيه بذكاء؟",
          "options": [
            "لبس 18 وبين الرقمين علامة زايد",
            "لبس 27 لأن مجموعه 9",
            "لبس 99",
            "كتب 9 على الشورت"
          ],
          "reasons": [
            "يطلع 9 بالحساب، بس مو هي",
            "هذا رونالدو مع ميلان",
            "الشورت عليه نفس رقم القميص"
          ]
        },
        {
          "key": "lg-balo-why",
          "variant": "what-happened",
          "difficulty": "medium",
          "brief": "Balotelli revealed a Why always me? T-shirt in the 2011 derby. (sources in content-sources/football/football-legends/legend-moments.json). Text question, no picture.",
          "subject": [
            "Mario Balotelli",
            "Manchester derby 2011"
          ],
          "readings": [
            {
              "source": "Sports Illustrated",
              "url": "https://www.si.com/soccer/greatest-goal-celebrations-all-time-ranked",
              "quote": "Having opened the scoring in the 22nd minute, Balotelli lifted up his City jersey to reveal a t-shirt that said: “Why always me?”"
            },
            {
              "source": "FourFourTwo",
              "url": "https://www.fourfourtwo.com/features/the-most-eccentric-characters-in-football",
              "quote": "Mario Balotelli's famous 'Why always me?' celebration in the Manchester derby"
            },
            {
              "source": "Sky Sports",
              "url": "https://www.skysports.com/football/news/11685/12670372/thirty-years-of-the-premier-league-the-most-memorable-moments",
              "quote": "'Why Always Me?': Mario Balotelli's celebration as Man City win 6-1 at Man Utd - October 2011"
            }
          ],
          "prompt": "وش كان مكتوب على فانيلة بالوتيلي لما سجل في ديربي مانشستر 2011؟",
          "options": [
            "Why always me?",
            "Just do it",
            "Who's next?",
            "Sorry not sorry"
          ],
          "reasons": [
            "شعار شركة رياضية مشهورة",
            "ما كانت هي الجملة",
            "جملة انتشرت بعدها"
          ]
        },
        {
          "key": "lg-drogba-war",
          "variant": "what-happened",
          "difficulty": "hard",
          "brief": "Didier Drogba knelt with his team-mates on TV and begged for an end to the civil war in 2005. (sources in content-sources/football/football-legends/legend-moments.json). Text question, no picture.",
          "subject": [
            "Didier Drogba",
            "Ivory Coast 2005"
          ],
          "readings": [
            {
              "source": "GOAL",
              "url": "https://www.goal.com/en/lists/we-beg-you-on-our-knees-how-chelsea-legend-didier-drogba-helped-halt-a-civil-war/blt8aba42456980b635",
              "quote": "“Today we implore you on our knees,” Drogba declared, dropping to one knee and prompting his teammates to do the same."
            },
            {
              "source": "CNN",
              "url": "https://amp.cnn.com/cnn/2017/11/11/football/ivory-coast-didier-drogba-stops-civil-war-copa",
              "quote": "By the time Drogba addressed the nation from the Al-Merrikh Stadium in October 2005, the civil war had been raging for three years."
            }
          ],
          "prompt": "ساحل العاج تأهلت لمونديال 2006. وش سوّى دروغبا في غرفة الملابس على الهوا؟",
          "options": [
            "ركع وطلب وقف الحرب",
            "أعلن اعتزاله",
            "وعد يبني ملعب",
            "اتصل على الرئيس"
          ],
          "reasons": [
            "كمّل دولي بعدها سنين",
            "بنى مستشفى، بس مو هنا",
            "الكلام كان لكل البلد"
          ]
        },
        {
          "key": "lg-r9-milan",
          "variant": "what-happened",
          "difficulty": "easy",
          "brief": "Ronaldo wore 99 at AC Milan because Filippo Inzaghi had the No. 9. (sources in content-sources/football/football-legends/legend-moments.json). Text question, no picture.",
          "subject": [
            "Ronaldo",
            "AC Milan 2007"
          ],
          "readings": [
            {
              "source": "FourFourTwo",
              "url": "https://www.fourfourtwo.com/features/footballers-who-wore-unusual-shirt-numbers",
              "quote": "Filippo Inzaghi wore the No.9 shirt at Milan, so Ronaldo chose 99 instead."
            },
            {
              "source": "Sportskeeda",
              "url": "https://www.sportskeeda.com/football/history-football-squad-numbers-explained",
              "quote": "Ronaldo famously wore number 99 for AC Milan; former Barnet manager Edgar Davids had assigned number 1 to himself with the hope of “starting a trend”; defender William Gallas donned the number 10 jersey during his spell at the Emirates Stadium and more recently, forward Samuel Eto’o turned out for Everton wearing number 5."
            }
          ],
          "prompt": "رونالدو البرازيلي راح ميلان ولقى الـ9 مع إنزاغي. أي رقم لبس؟",
          "options": [
            "99",
            "90",
            "18",
            "80"
          ],
          "reasons": [
            "فيه التسعة، بس مو هو اللي اختاره",
            "زامورانو لبسه في إنتر بعلامة زايد",
            "رقم رونالدينيو مع ميلان"
          ]
        },
        {
          "key": "lg-beckham-half",
          "variant": "against-whom",
          "difficulty": "medium",
          "brief": "David Beckham scored from the halfway line against Wimbledon in 1996. (sources in content-sources/football/football-legends/legend-moments.json). Text question, no picture.",
          "subject": [
            "David Beckham",
            "1996"
          ],
          "readings": [
            {
              "source": "FourFourTwo",
              "url": "https://www.fourfourtwo.com/features/iconic-premier-league-photos",
              "quote": "Spotting Wimbledon goalkeeper Neil Sullivan off his line, the 21-year-old Beckham audaciously lobbed him from the halfway line – and celebrated like it was easy (it probably was for him, to be fair)."
            },
            {
              "source": "theScore",
              "url": "https://www.thescore.com/epl/news/1347935",
              "quote": "Catching Neil Sullivan off his line in injury time at Wimbledon's temporary Selhurst Park digs, Manchester United product Beckham sent the ball onto a floating, swirling trajectory from before the halfway line that perfectly found the onion bag without the aid of a bounce."
            }
          ],
          "prompt": "بيكهام سجل هدف من نص الملعب في 1996. على مين؟",
          "options": [
            "ويمبلدون",
            "كريستال بالاس",
            "كوفنتري سيتي",
            "ساوثهامبتون"
          ],
          "reasons": [
            "المباراة كانت في ملعبه، بس مو ضده",
            "من فرق الدوري نفس الموسم",
            "من فرق الدوري نفس الموسم"
          ]
        },
        {
          "key": "lg-zidane-volley",
          "variant": "against-whom",
          "difficulty": "medium",
          "brief": "Zidane's 2002 Champions League final volley was against Bayer Leverkusen. (sources in content-sources/football/football-legends/legend-moments.json). Text question, no picture.",
          "subject": [
            "Zinedine Zidane",
            "2002"
          ],
          "readings": [
            {
              "source": "Bleacher Report",
              "url": "https://bleacherreport.com/articles/1006822-25-best-struck-soccer-goals-of-all-time",
              "quote": "In the 2002 Champions League final, Zinedine Zidane scored this volleyed goal for Real Madrid against Bayer Leverkusen."
            },
            {
              "source": "FourFourTwo",
              "url": "https://www.fourfourtwo.com/features/iconic-champions-league-images",
              "quote": "There can be few better examples than Zinedine Zidane’s decisive strike for Real Madrid against Bayer Leverkusen in 2002: an absolutely phenomenal left-footed volley from the edge of the box to secure the only Champions League winner’s medal of his career."
            },
            {
              "source": "90min",
              "url": "https://www.90min.com/best-goals-football-history",
              "quote": "Zinedine Zidane vs Bayer Leverkusen (2002)"
            }
          ],
          "prompt": "طايرة زيدان التاريخية في نهائي دوري الأبطال 2002، على مين كانت؟",
          "options": [
            "باير ليفركوزن",
            "بايرن ميونخ",
            "فالنسيا",
            "يوفنتوس"
          ],
          "reasons": [
            "بطل نفس البطولة السنة اللي قبلها",
            "خصم ريال مدريد في نهائي 2000",
            "فريق زيدان القديم، وخصم نهائي 1998"
          ]
        },
        {
          "key": "lg-henry-hand",
          "variant": "against-whom",
          "difficulty": "easy",
          "brief": "Thierry Henry's handball in 2009 was against the Republic of Ireland. (sources in content-sources/football/football-legends/legend-moments.json). Text question, no picture.",
          "subject": [
            "Thierry Henry",
            "2009"
          ],
          "readings": [
            {
              "source": "Sports Illustrated",
              "url": "https://www.si.com/soccer/2019/06/21/50-biggest-controversies-football-history",
              "quote": "😢🖐 #OnThisDay in 2009, Henry cheated Ireland out of a World Cup place with this BLATANT handball... pic.twitter.com/66xfyKq2RB"
            },
            {
              "source": "Bleacher Report",
              "url": "https://bleacherreport.com/articles/879337-25-of-the-weirdest-decisions-in-world-football-history",
              "quote": "What's mind-boggling is, given his unfavorable track record, controversial tactics and the French team already in the midst of a PR nightmare after Thierry Henry's handball against Ireland, why he was still in charge of the team before the tournament."
            }
          ],
          "prompt": "هنري لمس الكرة بيده وأهّل فرنسا لمونديال 2010. على حساب مين؟",
          "options": [
            "إيرلندا",
            "النرويج",
            "أوكرانيا",
            "صربيا"
          ],
          "reasons": [
            "من منتخبات نفس التصفيات",
            "خسرت الملحق من اليونان",
            "تصدرت مجموعة فرنسا وتأهلت"
          ]
        },
        {
          "key": "lg-scorpion",
          "variant": "against-whom",
          "difficulty": "medium",
          "brief": "René Higuita's scorpion kick was against England at Wembley in 1995. (sources in content-sources/football/football-legends/legend-moments.json). Text question, no picture.",
          "subject": [
            "René Higuita",
            "1995"
          ],
          "readings": [
            {
              "source": "CF Montréal",
              "url": "https://en.cfmontreal.com/news/famous-nicknames-second-part",
              "quote": "Between the goalposts, Higuita is well known for his spectacular “scorpion” save against England."
            },
            {
              "source": "FourFourTwo",
              "url": "https://www.fourfourtwo.com/features/the-most-eccentric-characters-in-football",
              "quote": "Rene Higuita performs his iconic scorpion kick for Colombia against England"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Ren%C3%A9_Higuita",
              "quote": "Higuita's most notable use of the scorpion was when he performed it while clearing a cross from Jamie Redknapp during a friendly against England at Wembley Stadium on 6 September 1995, earning him considerable media attention."
            }
          ],
          "prompt": "هيغيتا سوّى صدّة العقرب المشهورة قدام أي منتخب؟",
          "options": [
            "إنجلترا",
            "إيطاليا",
            "الكاميرون",
            "الأرجنتين"
          ],
          "reasons": [
            "منتخب كبير من نفس الفترة",
            "غلطته مع ميلا كانت قدامها",
            "كولومبيا فازت عليها 5-0 في 1993"
          ]
        },
        {
          "key": "lg-rc-fk",
          "variant": "against-whom",
          "difficulty": "easy",
          "brief": "Roberto Carlos's swerving free kick in 1997 was against France. (sources in content-sources/football/football-legends/legend-moments.json). Text question, no picture.",
          "subject": [
            "Roberto Carlos",
            "1997"
          ],
          "readings": [
            {
              "source": "90min",
              "url": "https://www.90min.com/best-goals-football-history",
              "quote": "Roberto Carlos was renowned for his dynamite-powered left foot and evidence of its ability was on full show in 1997 during a clash between Brazil and France."
            },
            {
              "source": "FourFourTwo",
              "url": "https://fourfourtwo.com/features/year-zero-making-ronaldo-barcelona-199697",
              "quote": "He was thus called up for the Tournoi de France, the pre-World Cup friendly shindig in which Roberto Carlos scored that banana free-kick, before Brazil headed off to the slightly bigger distraction of the Copa America."
            }
          ],
          "prompt": "فاول روبرتو كارلوس اللي لفّ لفة مستحيلة في 1997، على مين كان؟",
          "options": [
            "فرنسا",
            "إيطاليا",
            "إنجلترا",
            "هولندا"
          ],
          "reasons": [
            "لعبت نفس الدورة في 1997",
            "فازت بنفس الدورة في 1997",
            "البرازيل قابلتها في نصف نهائي 1998"
          ]
        },
        {
          "key": "lg-bergkamp-turn",
          "variant": "against-whom",
          "difficulty": "hard",
          "brief": "Dennis Bergkamp's spin goal in 2002 was against Newcastle. (sources in content-sources/football/football-legends/legend-moments.json). Text question, no picture.",
          "subject": [
            "Dennis Bergkamp",
            "2002"
          ],
          "readings": [
            {
              "source": "Sky Sports",
              "url": "https://www.skysports.com/football/news/11685/12670372/thirty-years-of-the-premier-league-the-most-memorable-moments",
              "quote": "Here is Dennis Bergkamp's historic goal for Arsenal at Newcastle that dazzled and took everyone by surprise!"
            },
            {
              "source": "90min",
              "url": "https://www.90min.com/best-goals-football-history",
              "quote": "Dennis Bergkamp is quick to shush those who claim his otherworldly strike against Newcastle in 2002 was a fluke."
            }
          ],
          "prompt": "بيركامب لفّ على المدافع بلمسة سحرية وسجل في 2002. على مين؟",
          "options": [
            "نيوكاسل",
            "ليستر سيتي",
            "أستون فيلا",
            "توتنهام"
          ],
          "reasons": [
            "سجل عليه هاتريك مشهور في 1997",
            "من فرق الدوري نفس الموسم",
            "غريم أرسنال في نفس الموسم"
          ]
        },
        {
          "key": "lg-ibra",
          "variant": "against-whom",
          "difficulty": "medium",
          "brief": "Zlatan Ibrahimović's long-range overhead kick in 2012 was against England. (sources in content-sources/football/football-legends/legend-moments.json). Text question, no picture.",
          "subject": [
            "Zlatan Ibrahimović",
            "2012"
          ],
          "readings": [
            {
              "source": "90min",
              "url": "https://www.90min.com/best-goals-football-history",
              "quote": "There may be some debate over the best overhead or acrobatic kick of all time, but we've opted for Zlatan Ibrahimovic's stunner against England in a 4-2 victory in 2012."
            },
            {
              "source": "Al Jazeera",
              "url": "https://www.aljazeera.com/gallery/2012/11/16/in-pictures-the-greatest-football-goals",
              "quote": "It’s been hailed as the (***)Goal of the Century(***) but is Zlatan Ibrahimovic(***)s fourth goal in Sweden(***)s 4-2 win over England worthy of a spot in the hall of fame? [Reuters]"
            }
          ],
          "prompt": "مقصية إبراهيموفيتش من خارج المنطقة في 2012، على أي منتخب؟",
          "options": [
            "إنجلترا",
            "إيطاليا",
            "فرنسا",
            "الدنمارك"
          ],
          "reasons": [
            "كعبه المشهور كان عليها في يورو 2004",
            "طايرته عليها كانت في يورو 2012",
            "جارة السويد، وسجل عليها في 2015"
          ]
        },
        {
          "key": "lg-vanbasten",
          "variant": "against-whom",
          "difficulty": "hard",
          "brief": "Marco van Basten's Euro 1988 final volley was against the Soviet Union. (sources in content-sources/football/football-legends/legend-moments.json). Text question, no picture.",
          "subject": [
            "Marco van Basten",
            "1988"
          ],
          "readings": [
            {
              "source": "90min",
              "url": "https://www.90min.com/best-goals-football-history",
              "quote": "Scoring the second goal in a 2-0 win over the Soviet Union, Van Basten launched an incredible volley over the head of Rinat Dasayev."
            },
            {
              "source": "Al Jazeera",
              "url": "https://www.aljazeera.com/gallery/2012/11/16/in-pictures-the-greatest-football-goals",
              "quote": "Or how about Marco Van Basten(***)s strike for the Netherlands against the Soviet Union in the 1988 European Championship final? [GETTY]"
            }
          ],
          "prompt": "طايرة فان باستن من زاوية شبه مستحيلة كانت في نهائي يورو 1988. على مين؟",
          "options": [
            "الاتحاد السوفييتي",
            "ألمانيا الغربية",
            "إنجلترا",
            "إيطاليا"
          ],
          "reasons": [
            "سجل عليها في نصف النهائي",
            "سجل عليها هاتريك في نفس البطولة",
            "طلعت من نصف النهائي في نفس البطولة"
          ]
        },
        {
          "key": "lg-gazza",
          "variant": "against-whom",
          "difficulty": "medium",
          "brief": "Paul Gascoigne's Euro 96 goal and dentist's chair celebration was against Scotland. (sources in content-sources/football/football-legends/legend-moments.json). Text question, no picture.",
          "subject": [
            "Paul Gascoigne",
            "Euro 96"
          ],
          "readings": [
            {
              "source": "Sports Illustrated",
              "url": "https://www.si.com/soccer/greatest-goal-celebrations-all-time-ranked",
              "quote": "Fortunately, it was only Lucozade in the bottle that was sprayed at Gazza as he lay flailing on his back after a sensational strike against the Scots."
            },
            {
              "source": "Bleacher Report",
              "url": "https://bleacherreport.com/articles/896237-50-of-our-all-time-favorite-must-see-goal-celebrations",
              "quote": "When England faced Scotland in a group stage match at the old Wembley Stadium, Gazza decided to pay homage to his notorious night of debauchery in a goal celebration."
            },
            {
              "source": "FourFourTwo",
              "url": "https://www.fourfourtwo.com/features/the-most-iconic-goal-celebrations",
              "quote": "After scoring a brilliant solo goal against Scotland, Paul Gascoigne lay down on the Wembley pitch as Alan Shearer, Steve McManaman and Jamie Redknapp poured liquid down his throat from a water bottle in a re-enactment of the \"dentist's chair\" routine."
            }
          ],
          "prompt": "غاسكوين رفع الكرة فوق المدافع وسجل وانسدح يشرب في يورو 96. على مين؟",
          "options": [
            "اسكتلندا",
            "هولندا",
            "ألمانيا",
            "سويسرا"
          ],
          "reasons": [
            "فازت عليها إنجلترا 4-1 في نفس المجموعة",
            "طلّعت إنجلترا في نصف النهائي",
            "تعادلت مع إنجلترا في أول مباراة"
          ]
        },
        {
          "key": "lg-weah-run",
          "variant": "against-whom",
          "difficulty": "hard",
          "brief": "George Weah's coast-to-coast goal for Milan was against Verona. (sources in content-sources/football/football-legends/legend-moments.json). Text question, no picture.",
          "subject": [
            "George Weah",
            "1996"
          ],
          "readings": [
            {
              "source": "Planet Football",
              "url": "https://www.planetfootball.com/nostalgia/forensic-analysis-george-weahs-solo-goal-verona-21-years",
              "quote": "Illustration of George Weah scoring for AC Milan against Verona."
            },
            {
              "source": "AC Milan",
              "url": "https://www.acmilan.com/en/club/legends/players/weah",
              "quote": "On 8 September 1996, Weah made the San Siro stadium explode in jubilation with his so-called coast-to-coast goal, running the length of the field before finding the back of the net against Verona."
            },
            {
              "source": "Sky Sport Italia (Italian)",
              "url": "https://sport.sky.it/calcio/serie-a/2018/09/08/accadde-oggi-gol-weah-milan-verona",
              "quote": "Accadde oggi, George Weah e il \"coast to coast\" contro il Verona"
            }
          ],
          "prompt": "جورج ويا قطع الملعب كله وسجل لميلان في 1996. على مين؟",
          "options": [
            "هيلاس فيرونا",
            "بارما",
            "سامبدوريا",
            "أودينيزي"
          ],
          "reasons": [
            "من فرق الدوري نفس الموسم",
            "من فرق الدوري نفس الموسم",
            "من فرق الدوري نفس الموسم"
          ]
        },
        {
          "key": "lg-cantona-kick",
          "variant": "against-whom",
          "difficulty": "medium",
          "brief": "Eric Cantona's kung-fu kick was at a Crystal Palace fan. (sources in content-sources/football/football-legends/legend-moments.json). Text question, no picture.",
          "subject": [
            "Eric Cantona",
            "1995"
          ],
          "readings": [
            {
              "source": "Khel Now",
              "url": "https://khelnow.com/football/2023-04-world-football-longest-bans-english-football-history",
              "quote": "Eric Cantona, who was banned for nine months in 1995 for kung fu kicking a Crystal Palace fan, is ranked fourth."
            },
            {
              "source": "90min",
              "url": "https://www.90min.com/posts/the-biggest-bans-in-football-history",
              "quote": "After hearing racial slurs from a member of the Crystal Palace crowd in 1995, Cantona lost his temper and kicked Matthew Simmons in the chest."
            },
            {
              "source": "Bleacher Report",
              "url": "https://bleacherreport.com/articles/2302746-the-10-strangest-football-press-conferences-ever",
              "quote": "Eric Cantona earned a four-month ban and 120 hours of community service after he kicked and punched an abusive Crystal Palace fan at Selhurst Park in January of 1995."
            }
          ],
          "prompt": "كانتونا نط وركل واحد من الجمهور في 1995. كان جمهور أي فريق؟",
          "options": [
            "كريستال بالاس",
            "ليدز يونايتد",
            "ليفربول",
            "تشيلسي"
          ],
          "reasons": [
            "فريق كانتونا القديم",
            "غريم مانشستر يونايتد",
            "من فرق لندن في نفس الموسم"
          ]
        },
        {
          "key": "lg-bale-final",
          "variant": "against-whom",
          "difficulty": "easy",
          "brief": "Gareth Bale's overhead kick in the 2018 Champions League final was against Liverpool. (sources in content-sources/football/football-legends/legend-moments.json). Text question, no picture.",
          "subject": [
            "Gareth Bale",
            "2018"
          ],
          "readings": [
            {
              "source": "Sports Mole",
              "url": "https://www.sportsmole.co.uk/football/feature/the-greatest-goals-of-all-time_579482.html",
              "quote": "Simply put, the greatest Champions League final goal of all time came from the flying left foot of Bale in the 2018 edition against Liverpool in Kyiv, which put Los Blancos on course for their record-extending 13th title."
            },
            {
              "source": "FourFourTwo",
              "url": "https://www.fourfourtwo.com/features/iconic-champions-league-images",
              "quote": "Gareth Bale takes flight against Liverpool"
            },
            {
              "source": "90min",
              "url": "https://www.90min.com/best-goals-football-history",
              "quote": "Gareth Bale vs Liverpool (2018)"
            }
          ],
          "prompt": "بيل نزل احتياط وسجل مقصية في نهائي دوري الأبطال 2018. على مين؟",
          "options": [
            "ليفربول",
            "يوفنتوس",
            "أتلتيكو مدريد",
            "بايرن ميونخ"
          ],
          "reasons": [
            "خصم نهائي 2017، ومقصية رونالدو كانت عليه",
            "خصم نهائي 2014 و2016",
            "طلّعه ريال مدريد في نصف نهائي نفس السنة"
          ]
        },
        {
          "key": "lg-ronaldo-overhead",
          "variant": "against-whom",
          "difficulty": "medium",
          "brief": "Cristiano Ronaldo's overhead kick in April 2018 was against Juventus. (sources in content-sources/football/football-legends/legend-moments.json). Text question, no picture.",
          "subject": [
            "Cristiano Ronaldo",
            "2018"
          ],
          "readings": [
            {
              "source": "Bleacher Report",
              "url": "https://bleacherreport.com/articles/2768286-cristiano-ronaldo-thanks-juventus-fans-for-applause-after-overhead-kick-goal",
              "quote": "Real Madrid forward Cristiano Ronaldo has thanked Juventus supporters after they stood to applaud his incredible second goal in the UEFA Champions League on Tuesday."
            },
            {
              "source": "GOAL",
              "url": "https://www.goal.com/en-gb/lists/cristiano-ronaldo-ronaldinho--12-players-that-brought-opposition-fans-to-their-feet/v2tnhugnhfx81l0g810ih6jel",
              "quote": "Ronaldo scored twice in a 3-0 victory for the visitors but it was his second, an inspired overhead kick, that led Juventus Stadium to salute his talents with a standing ovation."
            },
            {
              "source": "The Irish Times",
              "url": "https://irishtimes.com/sport/soccer/champions-league/ronaldo-thanks-juventus-supporters-for-applauding-goal-1.3450005",
              "quote": "Cristiano Ronaldo thanked Juventus fans who applauded his stunning bicycle kick goal for Real Madrid against the Italian side on Tuesday and said he had been hoping for a long time to score in such spectacular fashion."
            }
          ],
          "prompt": "كريستيانو سجل مقصية وجمهور الخصم وقف يصفق له في 2018. مين الخصم؟",
          "options": [
            "يوفنتوس",
            "ليفربول",
            "بايرن ميونخ",
            "باريس سان جيرمان"
          ],
          "reasons": [
            "مقصية بيل في نفس الموسم كانت عليه",
            "طلع من ريال مدريد في نفس الموسم",
            "طلع من ريال مدريد في نفس الموسم"
          ]
        }
      ]
    },
    {
      "familyKey": "legend-nicknames",
      "name": "ألقاب النجوم",
      "description": "لقب مشهور ومين صاحبه. السؤال وجوابه من bank بالحرف (content-sources/football/football-legends/legend-nicknames.json).",
      "playerSolve": "تربط اللقب بشكل اللاعب أو لعبه",
      "modality": "text",
      "mechanicFit": {
        "top-5": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "status": "active",
      "evidenceType": "none",
      "variants": [
        {
          "key": "who-nicknamed",
          "name": "مين صاحب اللقب؟",
          "brief": "لقب مشهور وصاحبه؛ السؤال والخيارات من bank بالحرف.",
          "evidenceType": "none",
          "capacity": 9
        }
      ],
      "bank": [
        {
          "key": "nk-waiter",
          "variant": "who-nicknamed",
          "difficulty": "medium",
          "brief": "Toni Kroos is nicknamed the Waiter. (sources in content-sources/football/football-legends/legend-nicknames.json). Text question, no picture.",
          "subject": [
            "Toni Kroos"
          ],
          "readings": [
            {
              "source": "90min",
              "url": "https://www.90min.com/posts/toni-kroos-the-german-passing-master-who-conquered-europe",
              "quote": "Such is the prowess of his pin-point passing, Kroos has been labelled 'Garçom' (Portuguese for waiter) by some of his teammates, as he seemingly always delivers the goods on a plate."
            },
            {
              "source": "FourFourTwo",
              "url": "https://www.fourfourtwo.com/features/footballers-with-great-nicknames",
              "quote": "Renowned for his supremely pinpoint passing ability, German great Toni Kroos earned the nickname ‘The Waiter’."
            }
          ],
          "prompt": "أي لاعب لقبوه «الجرسون» لأنه يوصّل الكرات على الصينية؟",
          "options": [
            "توني كروس",
            "مسعود أوزيل",
            "لوكا مودريتش",
            "تشابي ألونسو"
          ],
          "reasons": [
            "صانع لعب ألماني من نفس الجيل",
            "زميله في نفس خط الوسط",
            "ملك التمريرات الطويلة"
          ]
        },
        {
          "key": "nk-wardrobe",
          "variant": "who-nicknamed",
          "difficulty": "hard",
          "brief": "Papa Bouba Diop was nicknamed the Wardrobe. (sources in content-sources/football/football-legends/legend-nicknames.json). Text question, no picture.",
          "subject": [
            "Papa Bouba Diop"
          ],
          "readings": [
            {
              "source": "Bleacher Report",
              "url": "https://bleacherreport.com/articles/2018519-ranking-the-20-best-nicknames-in-world-football",
              "quote": "Papa Bouba Diop was given the nickname \"The Wardrobe\" while at Fulham for similar reasons."
            },
            {
              "source": "FourFourTwo",
              "url": "https://www.fourfourtwo.com/gallery/revealed-stories-behind-20-strangest-player-nicknames-football",
              "quote": "Standing 6ft 5in tall and almost as wide, Bouba Diop became known as \"The Wardrobe\" during his three years with Fulham in the mid-2000s."
            },
            {
              "source": "Sports Illustrated",
              "url": "https://www.si.com/soccer/2019/08/14/footballers-nicknames-15-weirdest-most-wonderful-monikers-beautiful-game",
              "quote": "Diop was a solid midfielder and a dominant presence in the changing rooms, and the Wardrobe had no fears in giving his teammates a severe dressing-down."
            }
          ],
          "prompt": "مين اللاعب الضخم اللي سمّوه «الدولاب» في فولهام؟",
          "options": [
            "بوبا ديوب",
            "باتريك فييرا",
            "كريستوفر سامبا",
            "أليو سيسيه"
          ],
          "reasons": [
            "لاعب وسط طويل من أصل سنغالي",
            "مدافع ضخم من نفس الفترة",
            "زميله في منتخب السنغال"
          ]
        },
        {
          "key": "nk-aeroplane",
          "variant": "who-nicknamed",
          "difficulty": "medium",
          "brief": "Vincenzo Montella was nicknamed the Little Aeroplane. (sources in content-sources/football/football-legends/legend-nicknames.json). Text question, no picture.",
          "subject": [
            "Vincenzo Montella"
          ],
          "readings": [
            {
              "source": "Sports Illustrated",
              "url": "https://www.si.com/soccer/2019/08/14/footballers-nicknames-15-weirdest-most-wonderful-monikers-beautiful-game",
              "quote": "Vincenzo Montella was a diminutive Italian winger who nailed a celebration early in his career, out-stretching his arms and running around miming an aeroplane."
            },
            {
              "source": "FourFourTwo",
              "url": "https://www.fourfourtwo.com/gallery/revealed-stories-behind-20-strangest-player-nicknames-football",
              "quote": "Montella scored plenty of goals for Sampdoria and Roma (less so during a later loan spell at Fulham), so his aeroplane-mimicking celebration became a familiar sight to Serie A fans throughout the 1990s."
            }
          ],
          "prompt": "مين المهاجم اللي سمّوه «الطيارة الصغيرة» من احتفاله؟",
          "options": [
            "مونتيلا",
            "فيليبو إنزاغي",
            "ديل فيكيو",
            "كريستيان فييري"
          ],
          "reasons": [
            "مهاجم إيطالي من نفس الجيل",
            "زميله في هجوم روما",
            "مهاجم إيطالي من نفس الجيل"
          ]
        },
        {
          "key": "nk-assassin",
          "variant": "who-nicknamed",
          "difficulty": "medium",
          "brief": "Ole Gunnar Solskjær was the Baby-faced Assassin. (sources in content-sources/football/football-legends/legend-nicknames.json). Text question, no picture.",
          "subject": [
            "Ole Gunnar Solskjær"
          ],
          "readings": [
            {
              "source": "RTÉ",
              "url": "https://www.rte.ie/sport/soccer/2018/1219/1018054-profile-baby-faced-assassin-to-plot-united-revival",
              "quote": "Known as the 'baby-faced assassin', Solskjaer once climbed off the bench and scored four times in an 8-1 win over Nottingham Forest."
            },
            {
              "source": "ESPN",
              "url": "https://global.espn.com/football/story/_/id/37619445/25-things-old-trafford-manager",
              "quote": "Solskjaer definitely wasn't the first sportsperson to be billed as the \"Baby-faced Assassin\" (many boxers have shared the moniker over the years), but he's the only top footballer to have it stick."
            },
            {
              "source": "Premier League",
              "url": "https://premierleague.com/news/705584",
              "quote": "Also known as the “baby-faced assassin” for his youthful looks and ruthless eye for goal, Solskjaer came off the bench to score four goals in 12 minutes in United’s 8-1 victory over Nottingham Forest in February 1999."
            }
          ],
          "prompt": "مين لقبه «القاتل أبو وجه طفولي»؟",
          "options": [
            "سولشاير",
            "مايكل أوين",
            "تيدي شيرينغهام",
            "روبي فاولر"
          ],
          "reasons": [
            "مهاجم صغير الوجه من نفس الفترة",
            "زميله في يونايتد، وسجل معه في نهائي 1999",
            "هداف ليفربول في نفس الفترة"
          ]
        },
        {
          "key": "nk-pitbull",
          "variant": "who-nicknamed",
          "difficulty": "medium",
          "brief": "Edgar Davids was nicknamed the Pitbull. (sources in content-sources/football/football-legends/legend-nicknames.json). Text question, no picture.",
          "subject": [
            "Edgar Davids"
          ],
          "readings": [
            {
              "source": "FourFourTwo",
              "url": "https://www.fourfourtwo.com/gallery/revealed-stories-behind-20-strangest-player-nicknames-football",
              "quote": "An all-action, energetic midfielder who routinely covered every blade of grass, Davids revealed to FFT that he was christened \"The Pitbull\" by Louis van Gaal during his time at Ajax."
            },
            {
              "source": "VICE",
              "url": "https://www.vice.com/en/article/the-cult-edgar-davids",
              "quote": "Quite rightly dubbed ‘The Pitbull’ by his then manager Louis van Gaal, Davids was a key member of the famous Ajax side which won the 1995 Champions League against holders AC Milan, and lost the following season’s final to another of Davids’ future opponents, Juventus."
            }
          ],
          "prompt": "مين لاعب الوسط الهولندي اللي لقبوه «البيتبول»؟",
          "options": [
            "إدغار دافيدز",
            "كلارنس سيدورف",
            "فيليب كوكو",
            "آرون فينتر"
          ],
          "reasons": [
            "هولندي من نفس الجيل ولاعب وسط",
            "هولندي من نفس الجيل ولاعب وسط",
            "هولندي من نفس الجيل ولاعب وسط"
          ]
        },
        {
          "key": "nk-tractor",
          "variant": "who-nicknamed",
          "difficulty": "hard",
          "brief": "Javier Zanetti was nicknamed the Tractor. (sources in content-sources/football/football-legends/legend-nicknames.json). Text question, no picture.",
          "subject": [
            "Javier Zanetti"
          ],
          "readings": [
            {
              "source": "FourFourTwo",
              "url": "https://www.fourfourtwo.com/gallery/revealed-stories-behind-20-strangest-player-nicknames-football",
              "quote": "A tireless midfield runner who got up and down the pitch for 90 minutes, Zanetti was first christened \"The Tractor\" during his early years in Argentina."
            },
            {
              "source": "Football365",
              "url": "https://www.football365.com/news/portrait-of-an-icon-javier-zanetti",
              "quote": "Nicknamed El Tractor in reference to his stamina and strength, that moniker fails to represent Zanetti’s poise, range of passing, vision and anticipation."
            }
          ],
          "prompt": "مين نجم إنتر اللي لقبوه «التراكتور» لأنه ما يتعب؟",
          "options": [
            "خافيير زانيتي",
            "إستيبان كامبياسو",
            "ماركو ماتيرازي",
            "مايكون"
          ],
          "reasons": [
            "زميله الأرجنتيني في إنتر",
            "زميله في إنتر",
            "ظهير إنتر في نفس الفترة"
          ]
        },
        {
          "key": "nk-adriano",
          "variant": "who-nicknamed",
          "difficulty": "easy",
          "brief": "Adriano was nicknamed L'Imperatore, the Emperor. (sources in content-sources/football/football-legends/legend-nicknames.json). Text question, no picture.",
          "subject": [
            "Adriano"
          ],
          "readings": [
            {
              "source": "Sports Illustrated",
              "url": "https://www.si.com/soccer/2019/08/14/footballers-nicknames-15-weirdest-most-wonderful-monikers-beautiful-game",
              "quote": "Cristiano Ronaldo is CR7, Adriano is L'imperatore, Ronaldo de Assis Moreira will forever be Ronaldinho."
            },
            {
              "source": "Inter",
              "url": "https://www.inter.it/en/news/2022-04-19-adriano-back-at-san-siro",
              "quote": "The Emperor, who left a monumental mark on Inter fans during his spell at the club, was back at San Siro for the Coppa Italia semi-final."
            }
          ],
          "prompt": "مين «الإمبراطور» في إنتر؟",
          "options": [
            "أدريانو",
            "رونالدو",
            "كريسبو",
            "أوبافيمي مارتينز"
          ],
          "reasons": [
            "برازيلي لقبه «الظاهرة»",
            "مهاجم إنتر في نفس الفترة",
            "مهاجم إنتر في نفس الفترة"
          ]
        },
        {
          "key": "nk-ponytail",
          "variant": "who-nicknamed",
          "difficulty": "easy",
          "brief": "Roberto Baggio was the Divine Ponytail. (sources in content-sources/football/football-legends/legend-nicknames.json). Text question, no picture.",
          "subject": [
            "Roberto Baggio"
          ],
          "readings": [
            {
              "source": "FOX Sports",
              "url": "https://www.foxsports.com/stories/soccer/world-cup-100-best-moments-messi-maradona-ronaldo-pele-mbappe-usa",
              "quote": "Roberto Baggio remains one of Italy's most iconic players ever, but a costly lapse by \"The Divine Ponytail\" would see his team lose in a heartbreaking fashion to Brazil in the 1994 final at the Rose Bowl."
            },
            {
              "source": "FourFourTwo",
              "url": "https://www.fourfourtwo.com/features/footballers-with-great-nicknames",
              "quote": "One of the very best players in the world during the 90s, Italian icon Roberto Baggio was dubbed ‘Il Divin Codino’ (‘The Divine Ponytail’)."
            },
            {
              "source": "90min",
              "url": "https://www.90min.com/posts/greatest-nicknames-in-football",
              "quote": "Roberto Baggio (“The Divine Ponytail”)"
            }
          ],
          "prompt": "مين «صاحب ذيل الحصان الإلهي»؟",
          "options": [
            "روبرتو باجيو",
            "باولو مالديني",
            "غابرييل باتيستوتا",
            "كلاوديو كانيجيا"
          ],
          "reasons": [
            "نجم إيطالي من نفس الجيل",
            "مهاجم شعره طويل من نفس الجيل",
            "نجم شعره طويل من نفس الجيل"
          ]
        },
        {
          "key": "nk-flea",
          "variant": "who-nicknamed",
          "difficulty": "easy",
          "brief": "Lionel Messi is nicknamed La Pulga, the Flea. (sources in content-sources/football/football-legends/legend-nicknames.json). Text question, no picture.",
          "subject": [
            "Lionel Messi"
          ],
          "readings": [
            {
              "source": "FourFourTwo",
              "url": "https://www.fourfourtwo.com/features/footballers-with-great-nicknames",
              "quote": "You might well refer to him as the GOAT, but Lionel Messi’s nickname is ‘La Pulga’ (Spanish for ‘The Flea’)."
            },
            {
              "source": "Bleacher Report",
              "url": "https://bleacherreport.com/articles/1882240-20-best-nicknames-in-world-football",
              "quote": "6: Lionel Messi (La Pulga)"
            }
          ],
          "prompt": "مين لقبه «البرغوث» من صغره في الأرجنتين؟",
          "options": [
            "ميسي",
            "سيرجيو أغويرو",
            "كارلوس تيفيز",
            "خافيير سافيولا"
          ],
          "reasons": [
            "أرجنتيني لقبه «الكون»",
            "أرجنتيني لقبه «الأباتشي»",
            "أرجنتيني لقبه «الأرنب»"
          ]
        }
      ]
    },
    {
      "familyKey": "legend-gulf",
      "name": "نجوم في الخليج",
      "description": "نجم عالمي لعب في نادي خليجي. السؤال وجوابه من bank بالحرف (content-sources/football/football-legends/legend-gulf.json).",
      "playerSolve": "تتذكر نجوم العالم لما جوا الخليج",
      "modality": "text",
      "mechanicFit": {
        "top-5": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "status": "active",
      "evidenceType": "none",
      "variants": [
        {
          "key": "gulf-club",
          "name": "أي نادي؟",
          "brief": "نادي خليجي لعب له نجم عالمي، أو العكس؛ السؤال والخيارات من bank بالحرف.",
          "evidenceType": "none",
          "capacity": 8
        }
      ],
      "bank": [
        {
          "key": "gf-batistuta",
          "variant": "gulf-club",
          "difficulty": "medium",
          "brief": "Gabriel Batistuta played for Al-Arabi in Qatar. (sources in content-sources/football/football-legends/legend-gulf.json). Text question, no picture.",
          "subject": [
            "Gabriel Batistuta"
          ],
          "readings": [
            {
              "source": "Sports Village Square",
              "url": "https://sportsvillagesquare.com/2023/01/04/ageing-stars-drawn-to-gulf-for-one-last-payday/",
              "quote": "These included French defenders Frank Leboeuf and Marcel Desailly, as well as Spain’s Pep Guardiola and Fernando Hierro, in addition to Argentina’s Gabriel Batistuta, who scored a record-breaking 25 goals in his first season with the Al-Arabi club."
            },
            {
              "source": "FourFourTwo",
              "url": "https://www.fourfourtwo.com/features/the-maddest-career-moves-of-football-legends",
              "quote": "An Argentina, Fiorentina and Roma icon, Gabriel Batistuta went out with a bang (in a way) by scoring typically prolifically for Qatari club Al-Arabi."
            },
            {
              "source": "ESPN",
              "url": "https://global.espn.com/football/story/_/id/37619440/batistuta-desailly-xavi-sneijder-qatari-football-highest-profile-signings-ever",
              "quote": "Gabriel Batistuta - Al Arabi (2003-05)"
            }
          ],
          "prompt": "وين ختم باتيستوتا مشواره في 2005، في أي نادي خليجي؟",
          "options": [
            "العربي القطري",
            "السد القطري",
            "الريان القطري",
            "الغرافة القطري"
          ],
          "reasons": [
            "لعب له راؤول وتشافي",
            "لعب له هييرو",
            "لعب له ديسايي"
          ]
        },
        {
          "key": "gf-guardiola",
          "variant": "gulf-club",
          "difficulty": "medium",
          "brief": "Pep Guardiola played for Al-Ahli in Doha. (sources in content-sources/football/football-legends/legend-gulf.json). Text question, no picture.",
          "subject": [
            "Pep Guardiola"
          ],
          "readings": [
            {
              "source": "ESPN",
              "url": "https://global.espn.com/football/story/_/id/37619440/batistuta-desailly-xavi-sneijder-qatari-football-highest-profile-signings-ever",
              "quote": "Pep Guardiola is perhaps less synonymous with Al Ahli Doha as he is with Barcelona, the club he played for, captained and managed with tremendous success."
            },
            {
              "source": "FourFourTwo",
              "url": "https://www.fourfourtwo.com/features/football-legends-who-played-in-bizarre-places",
              "quote": "The midfielder was then lured to Qatar by Al-Ahli in 2003. Two years later, Guardiola judged he had one more move left in him, joining Dorados de Sinaloa in Mexico so he could work under his future assistant, Juanma Lillo."
            }
          ],
          "prompt": "غوارديولا لعب في الخليج قبل ما يصير مدرب. مع أي نادي؟",
          "options": [
            "الأهلي القطري",
            "السد القطري",
            "العربي القطري",
            "الجزيرة الإماراتي"
          ],
          "reasons": [
            "لعب له راؤول وتشافي",
            "لعب له باتيستوتا",
            "لعب له جورج ويا"
          ]
        },
        {
          "key": "gf-raul",
          "variant": "gulf-club",
          "difficulty": "medium",
          "brief": "Raúl played for Al-Sadd in Qatar. (sources in content-sources/football/football-legends/legend-gulf.json). Text question, no picture.",
          "subject": [
            "Raúl"
          ],
          "readings": [
            {
              "source": "Sports Village Square",
              "url": "https://sportsvillagesquare.com/2023/01/04/ageing-stars-drawn-to-gulf-for-one-last-payday/",
              "quote": "Al-Sadd’s more successful snatches include Spaniard Raul, who joined in 2012 and clinched the Qatar League title in his first season."
            },
            {
              "source": "ESPN",
              "url": "https://global.espn.com/football/story/_/id/37619440/batistuta-desailly-xavi-sneijder-qatari-football-highest-profile-signings-ever",
              "quote": "Jasper Juinen/Getty ImagesA veteran of three FIFA World Cups and two European Championships with Spain, Raul arrived in Qatar in 2012 by signing a one-year contract with Al Sadd, who had won the AFC Champions League a season prior."
            }
          ],
          "prompt": "أسطورة ريال مدريد راؤول لعب في أي نادي قطري؟",
          "options": [
            "السد",
            "الريان",
            "العربي",
            "الغرافة"
          ],
          "reasons": [
            "لعب له هييرو",
            "لعب له باتيستوتا",
            "لعب له ديسايي"
          ]
        },
        {
          "key": "gf-stoichkov",
          "variant": "gulf-club",
          "difficulty": "hard",
          "brief": "Hristo Stoichkov played for Al-Nassr. (sources in content-sources/football/football-legends/legend-gulf.json). Text question, no picture.",
          "subject": [
            "Hristo Stoichkov",
            "1998"
          ],
          "readings": [
            {
              "source": "Sports Village Square",
              "url": "https://sportsvillagesquare.com/2023/01/04/ageing-stars-drawn-to-gulf-for-one-last-payday/",
              "quote": "In 1998, Al Nassr launched its own bid to attract top talent by signing Hristo Stoichkov, widely regarded as the greatest Bulgarian football player of all time."
            },
            {
              "source": "FourFourTwo",
              "url": "https://www.fourfourtwo.com/features/football-legends-who-played-in-bizarre-places",
              "quote": "His second spell at the Camp Nou ended in 1998, when the Bulgarian was snapped up by Al-Nassr in Saudi Arabia (long before that was the done thing)."
            }
          ],
          "prompt": "أي نجم لبس قميص النصر السعودي في 1998، وهو فايز بالكرة الذهبية؟",
          "options": [
            "ستويتشكوف",
            "جورج ويا",
            "لوثار ماتيوس",
            "جان بيير بابان"
          ],
          "reasons": [
            "لعب للجزيرة الإماراتي",
            "فاز بها في 1990 وما لعب في السعودية",
            "فاز بها في 1991 وما لعب في السعودية"
          ]
        },
        {
          "key": "gf-bebeto",
          "variant": "gulf-club",
          "difficulty": "hard",
          "brief": "Bebeto played for Al-Ittihad in Saudi Arabia. (sources in content-sources/football/football-legends/legend-gulf.json). Text question, no picture.",
          "subject": [
            "Bebeto",
            "Al-Ittihad"
          ],
          "readings": [
            {
              "source": "Record (Portuguese)",
              "url": "https://www.record.pt/internacional/detalhe/bebeto-despedido",
              "quote": "O atacante brasileiro Bebeto foi este fim-de-semana despedido pelo Al Ittihad, informou o clube da Arábia Saudita."
            },
            {
              "source": "FourFourTwo",
              "url": "https://www.fourfourtwo.com/features/football-legends-who-played-in-bizarre-places",
              "quote": "But Bebeto also turned out for Mexican side Toros Neza and Japanese outfit Kashima Antlers, before finishing up at Al-Ittihad in Saudi Arabia."
            }
          ],
          "prompt": "بطل العالم 1994 بيبيتو لعب في أي نادي سعودي؟",
          "options": [
            "الاتحاد",
            "النصر",
            "الهلال",
            "الأهلي"
          ],
          "reasons": [
            "لعب له ستويتشكوف",
            "لعب له ريفيلينو",
            "من كبار جدة"
          ]
        },
        {
          "key": "gf-cannavaro",
          "variant": "gulf-club",
          "difficulty": "medium",
          "brief": "Fabio Cannavaro finished his career at Al-Ahli in Dubai. (sources in content-sources/football/football-legends/legend-gulf.json). Text question, no picture.",
          "subject": [
            "Fabio Cannavaro",
            "Al-Ahli Dubai"
          ],
          "readings": [
            {
              "source": "Sports Village Square",
              "url": "https://sportsvillagesquare.com/2023/01/04/ageing-stars-drawn-to-gulf-for-one-last-payday/",
              "quote": "Fabio Cannavaro, who led Italy to World Cup glory in 2006, joined the Al-Ahli club in Dubai for one season in 2011."
            },
            {
              "source": "Gulf News",
              "url": "https://gulfnews.com/sport/football/al-ahli-captain-fabio-cannavaro-retires-1.430153",
              "quote": "Dubai: After weeks of speculation, Al Ahli captain Fabio Cannavaro announced his retirement from football on Saturday."
            }
          ],
          "prompt": "كانافارو رفع كأس العالم 2006 وختم مسيرته في أي نادي خليجي؟",
          "options": [
            "الأهلي الإماراتي",
            "الجزيرة الإماراتي",
            "السد القطري",
            "العربي القطري"
          ],
          "reasons": [
            "لعب له جورج ويا",
            "لعب له راؤول وتشافي",
            "لعب له باتيستوتا"
          ]
        },
        {
          "key": "gf-rivelino",
          "variant": "gulf-club",
          "difficulty": "hard",
          "brief": "Rivellino played for Al-Hilal in the late 1970s. (sources in content-sources/football/football-legends/legend-gulf.json). Text question, no picture.",
          "subject": [
            "Rivellino",
            "Al-Hilal"
          ],
          "readings": [
            {
              "source": "Sports Village Square",
              "url": "https://sportsvillagesquare.com/2023/01/04/ageing-stars-drawn-to-gulf-for-one-last-payday/",
              "quote": "Since Brazilian legend Rivelino joined Saudi Arabian side Al-Hilal in the late 1970s the Gulf region has become a lucrative haven as a final staging post for ageing stars."
            },
            {
              "source": "DAZN",
              "url": "https://www.dazn.com/en-CA/news/soccer/al-hilal-return-to-their-brazilian-roots/16ffcb9jfum6i1wk7o2zetsw82",
              "quote": "Rivellino’s influence and his 'atomic kick' had such an impact that Al Hilal continued to invest heavily in talent from the five-time world champions."
            }
          ],
          "prompt": "أي بطل عالم برازيلي لعب للهلال السعودي في آخر السبعينات؟",
          "options": [
            "ريفيلينو",
            "جيرزينيو",
            "توستاو",
            "كارلوس ألبرتو"
          ],
          "reasons": [
            "زميله في منتخب 1970",
            "زميله في منتخب 1970",
            "قائد منتخب 1970"
          ]
        },
        {
          "key": "gf-weah",
          "variant": "gulf-club",
          "difficulty": "hard",
          "brief": "George Weah played for Al-Jazira in Abu Dhabi. (sources in content-sources/football/football-legends/legend-gulf.json). Text question, no picture.",
          "subject": [
            "George Weah",
            "Al-Jazira"
          ],
          "readings": [
            {
              "source": "Flashscore",
              "url": "https://www.flashscore.co.uk/news/ageing-football-stars-drawn-to-gulf-for-one-last-payday/0UsIBFbE/",
              "quote": "Liberian George Weah, 1995 Ballon d'Or winner, played with Abu Dhabi's Al Jazira club for two seasons between 2001 and 2003."
            },
            {
              "source": "The National",
              "url": "https://www.thenationalnews.com/sport/the-10-greatest-foreign-players-to-grace-uae-football-part-i-10-6-1.39794",
              "quote": "“The great George Weah played for Al Jazira, but I have to say maybe Oliveira’s impact was very important, as we won many trophies.”"
            }
          ],
          "prompt": "جورج ويا لعب في أي نادي خليجي؟",
          "options": [
            "الجزيرة الإماراتي",
            "الأهلي الإماراتي",
            "العربي القطري",
            "الأهلي القطري"
          ],
          "reasons": [
            "لعب له كانافارو",
            "لعب له باتيستوتا",
            "لعب له غوارديولا"
          ]
        }
      ]
    },
    {
      "familyKey": "legend-numbers",
      "name": "أرقام الأساطير",
      "description": "رقم مرتبط بقصة نجم: قميصه، إيقافه، رقمه القياسي، أو عمره لما وقف. السؤال وجوابه من bank بالحرف (content-sources/football/football-legends/legend-numbers.json).",
      "playerSolve": "تتذكر الرقم أو تقدّره من القصة",
      "modality": "numeric",
      "mechanicFit": {
        "top-5": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "closestSliderMode": "numeric-range",
      "status": "paused",
      "pausedReason": "Owner review 2026-12-26: أرقام غريبة مثل ساعات خدمة كانتونا.",
      "evidenceType": "none",
      "variants": [
        {
          "key": "shirt",
          "name": "رقم القميص",
          "brief": "رقم نجم مع نادي مسمّى؛ السؤال والرقم من bank بالحرف.",
          "closestSliderMode": "numeric-range",
          "batchShare": 0.2,
          "evidenceType": "none",
          "capacity": 14
        },
        {
          "key": "small-count",
          "name": "إيقافات ولحظات",
          "brief": "مباريات إيقاف أو رقم صغير له قصة؛ السؤال والرقم من bank بالحرف.",
          "closestSliderMode": "numeric-range",
          "batchShare": 0.2,
          "evidenceType": "none",
          "capacity": 7
        },
        {
          "key": "big-count",
          "name": "رقم قياسي",
          "brief": "رقم كبير له قصة؛ السؤال والرقم من bank بالحرف.",
          "closestSliderMode": "numeric-range",
          "evidenceType": "none",
          "capacity": 4
        },
        {
          "key": "career-end",
          "name": "نهاية المشوار",
          "brief": "عمر نجم وقت اعتزاله أو عدد مواسمه؛ السؤال والرقم من bank بالحرف.",
          "closestSliderMode": "numeric-range",
          "evidenceType": "none",
          "capacity": 7
        }
      ],
      "bank": [
        {
          "key": "ls-dinho",
          "variant": "shirt",
          "difficulty": "medium",
          "brief": "Ronaldinho wore 80 at AC Milan. (sources in content-sources/football/football-legends/legend-numbers.json). Text question, no picture.",
          "subject": [
            "Ronaldinho",
            "AC Milan 2008"
          ],
          "readings": [
            {
              "source": "MLSsoccer.com",
              "url": "https://mlssoccer.com/news/ronaldinho-wear-no-80-ac-milan",
              "quote": "Ronaldinho will wear the number 80 jersey at AC Milan, the club have confirmed."
            },
            {
              "source": "The Daily Star",
              "url": "https://www.thedailystar.net/news-detail-47007",
              "quote": "New AC Milan signing Ronaldinho will wear the number 80 shirt this season, the club said on Monday."
            },
            {
              "source": "Teletica (Spanish)",
              "url": "https://www.teletica.com/bbc-news-mundo/la-historia-detras-de-los-numeros-mas-extranos-utilizados-por-los-futbolistas_149827",
              "quote": "La elección del 80 de Ronaldinho ocurrió porque cuando llegó al Milán, el 10 que él quería ya lo tenía Clarence Seedorf."
            }
          ],
          "prompt": "كم كان رقم رونالدينيو في ميلان؟",
          "correctValue": 80,
          "slider": {
            "min": 1,
            "max": 99,
            "step": 1,
            "unit": "رقم القميص"
          }
        },
        {
          "key": "ls-sheva",
          "variant": "shirt",
          "difficulty": "hard",
          "brief": "Shevchenko wore 76 on his return to Milan. (sources in content-sources/football/football-legends/legend-numbers.json). Text question, no picture.",
          "subject": [
            "Andriy Shevchenko",
            "AC Milan 2008"
          ],
          "readings": [
            {
              "source": "Sportskeeda",
              "url": "https://www.sportskeeda.com/football/history-football-squad-numbers-explained",
              "quote": "The likes of Ronaldinho, Andriy Shevchenko and Mathieu Flamini have played with 80, 76 and 84 on their backs respectively, for AC Milan."
            },
            {
              "source": "FourFourTwo",
              "url": "https://www.fourfourtwo.com/features/the-most-iconic-player-to-wear-every-shirt-number",
              "quote": "Mathieu Flamini took the No.84 when he joined, as that was he birth year; Andriy Shevchenko re-signed and found his old number was taken, so plumped for the No.76."
            },
            {
              "source": "Teletica (Spanish)",
              "url": "https://www.teletica.com/bbc-news-mundo/la-historia-detras-de-los-numeros-mas-extranos-utilizados-por-los-futbolistas_149827",
              "quote": "Entonces escogió el 80, el año de su nacimiento, y de esta manera inició una tendencia que se extendió a jugadores como Andriy Shevchenko, que eligió el 76, o Mathieu Flamini, que tenía el 84."
            }
          ],
          "prompt": "شيفتشينكو رجع لميلان في 2008 ورقمه القديم مأخوذ. كم لبس؟",
          "correctValue": 76,
          "slider": {
            "min": 1,
            "max": 99,
            "step": 1,
            "unit": "رقم القميص"
          }
        },
        {
          "key": "ls-buffon",
          "variant": "shirt",
          "difficulty": "hard",
          "brief": "Buffon wore 77 when he returned to Juventus in 2019. (sources in content-sources/football/football-legends/legend-numbers.json). Text question, no picture.",
          "subject": [
            "Gianluigi Buffon",
            "Juventus 2019"
          ],
          "readings": [
            {
              "source": "Sportskeeda",
              "url": "https://sportskeeda.com/football/5-famous-footballers-weird-jersey-numbers-alexander-arnold-ronaldinho",
              "quote": "Incidentially, Buffon still wears 77 to this day during his second spell with Juventus after turning down Wojciech Szczesny's offer of wearing his famous number one shirt again."
            },
            {
              "source": "90min",
              "url": "https://www.90min.com/es/posts/10-futbolistas-que-llevaron-dorsales-peculiares",
              "quote": "Gianluigi Buffon (88 y 77)"
            }
          ],
          "prompt": "بوفون رجع ليوفنتوس في 2019 وما أخذ الـ1. كم كان رقمه؟",
          "correctValue": 77,
          "slider": {
            "min": 1,
            "max": 99,
            "step": 1,
            "unit": "رقم القميص"
          }
        },
        {
          "key": "ls-liza",
          "variant": "shirt",
          "difficulty": "hard",
          "brief": "Lizarazu wore 69 at Bayern Munich. (sources in content-sources/football/football-legends/legend-numbers.json). Text question, no picture.",
          "subject": [
            "Bixente Lizarazu",
            "Bayern 2005"
          ],
          "readings": [
            {
              "source": "Bleacher Report",
              "url": "https://bleacherreport.com/articles/1092034-world-football-the-eight-worst-squad-number-blasphemers",
              "quote": "Instead of taking a respectable ‘teen’ squad number, Lizarazu chose 69."
            },
            {
              "source": "90min",
              "url": "https://www.90min.com/posts/strangest-shirt-numbers-football-history-donnarumma-ronaldo-messi",
              "quote": "Upon his 2005 return to Bayern Munich, Lizarazu opted to take the shirt number 69, which at a glance, is rather funny."
            },
            {
              "source": "FourFourTwo",
              "url": "https://www.fourfourtwo.com/features/the-most-iconic-player-to-wear-every-shirt-number",
              "quote": "World Cup winner Bixente Lizarazu wore the squad No.69 at Bayern Munich as he was born in 1969, measured 169cm and weighed 69kg."
            }
          ],
          "prompt": "كم كان رقم ليزارازو لما رجع لبايرن ميونخ في 2005؟",
          "correctValue": 69,
          "slider": {
            "min": 1,
            "max": 99,
            "step": 1,
            "unit": "رقم القميص"
          }
        },
        {
          "key": "ls-trent",
          "variant": "shirt",
          "difficulty": "medium",
          "brief": "Alexander-Arnold wore 66 at Liverpool. (sources in content-sources/football/football-legends/legend-numbers.json). Text question, no picture.",
          "subject": [
            "Trent Alexander-Arnold",
            "Liverpool"
          ],
          "readings": [
            {
              "source": "SPORTbible",
              "url": "https://www.sportbible.com/football/england/phil-foden-man-city-england-tattoo-euro-2024-757672-20240617",
              "quote": "He isn't the only player to don an unusual shirt number, with Trent Alexander-Arnold still wearing number 66 at Liverpool despite his status as a key player at Anfield."
            },
            {
              "source": "Sportskeeda",
              "url": "https://sportskeeda.com/football/5-famous-footballers-weird-jersey-numbers-alexander-arnold-ronaldinho",
              "quote": "While many academy players generally have higher numbers before moving onto conventional first-team numbers, Alexander-Arnold has chosen to keep wearing the shirt number 66."
            },
            {
              "source": "ESPN",
              "url": "https://africa.espn.com/football/story/_/id/37613741/what-inspires-soccer-players-strange-squad-numbers-clairvoyants-michael-jordan-basic-arithmetic",
              "quote": "He may be well established as Liverpool's first-choice right-back, as well as being a Premier League and Champions League winner, but Alexander-Arnold still eschews the more orthodox No.2 shirt in favour of his old No.66 squad number."
            }
          ],
          "prompt": "كم كان رقم ترينت أرنولد في ليفربول؟",
          "correctValue": 66,
          "slider": {
            "min": 1,
            "max": 99,
            "step": 1,
            "unit": "رقم القميص"
          }
        },
        {
          "key": "ls-balo",
          "variant": "shirt",
          "difficulty": "easy",
          "brief": "Balotelli wore 45 at Inter, City, Milan and Liverpool. (sources in content-sources/football/football-legends/legend-numbers.json). Text question, no picture.",
          "subject": [
            "Mario Balotelli",
            "Manchester City"
          ],
          "readings": [
            {
              "source": "Sports Mole",
              "url": "https://sportsmole.co.uk/football/liverpool/news/balotelli-explains-his-squad-number-choice_173185.html",
              "quote": "New Liverpool striker Mario Balotelli has revealed why he has chosen 45 as his squad number throughout his career."
            },
            {
              "source": "90min",
              "url": "https://www.90min.com/posts/strangest-shirt-numbers-football-history-donnarumma-ronaldo-messi",
              "quote": "Football's favourite loose cannon of the 2010s, Balotelli's justification for wearing number 45 is honestly bulletproof."
            },
            {
              "source": "FourFourTwo",
              "url": "https://www.fourfourtwo.com/features/ranked-the-10-worst-squad-number-choices-in-history",
              "quote": "While fellow forward Mario Balotelli opted for the No.45 at Manchester City, since four and five equals nine, Big Zamo was a little more on-the-nose, wearing the No.18 in Serie A but putting a little \"+\" between the two numbers."
            }
          ],
          "prompt": "كم كان رقم بالوتيلي المشهور في سيتي وميلان؟",
          "correctValue": 45,
          "slider": {
            "min": 1,
            "max": 99,
            "step": 1,
            "unit": "رقم القميص"
          }
        },
        {
          "key": "ls-yaya",
          "variant": "shirt",
          "difficulty": "medium",
          "brief": "Yaya Touré wore 42 at Manchester City. (sources in content-sources/football/football-legends/legend-numbers.json). Text question, no picture.",
          "subject": [
            "Yaya Touré",
            "Manchester City"
          ],
          "readings": [
            {
              "source": "GOAL",
              "url": "https://www.goal.com/en/lists/antoine-semenyo-shirt-number-revealed-transfer-man-city-ghana-international-winger-yaya-toure/bltbc69e36a8a0efa16",
              "quote": "He is, however, adamant that Blues legend Yaya Toure had no bearing on his decision to take No.42."
            },
            {
              "source": "Sports Illustrated",
              "url": "https://www.si.com/soccer/antoine-semenyo-man-city-legend-shirt-number-blockbuster-transfer",
              "quote": "No player has worn the No. 42 at City since Toure who took it up throughout his eight seasons in Manchester."
            },
            {
              "source": "FourFourTwo",
              "url": "https://www.fourfourtwo.com/features/the-most-iconic-player-to-wear-every-shirt-number",
              "quote": "No.42: Yaya Toure"
            }
          ],
          "prompt": "كم كان رقم يايا توريه في مانشستر سيتي؟",
          "correctValue": 42,
          "slider": {
            "min": 1,
            "max": 99,
            "step": 1,
            "unit": "رقم القميص"
          }
        },
        {
          "key": "ls-foden",
          "variant": "shirt",
          "difficulty": "medium",
          "brief": "Phil Foden wears 47 at Manchester City. (sources in content-sources/football/football-legends/legend-numbers.json). Text question, no picture.",
          "subject": [
            "Phil Foden",
            "Manchester City"
          ],
          "readings": [
            {
              "source": "Heart",
              "url": "https://heart.co.uk/showbiz/phil-foden-number-47-tattoo-meaning",
              "quote": "Why does Phil Foden have the number 47 tattoo?"
            },
            {
              "source": "SPORTbible",
              "url": "https://www.sportbible.com/football/england/phil-foden-man-city-england-tattoo-euro-2024-757672-20240617",
              "quote": "The reason is his grandfather, Walter, who passed away at the age of just 47 when Foden was young."
            },
            {
              "source": "FourFourTwo",
              "url": "https://www.fourfourtwo.com/features/the-most-iconic-player-to-wear-every-shirt-number",
              "quote": "The fact that Phil Foden didn't get the No.10 when Sergio Aguero left suggests he might never upgrade his No.47."
            }
          ],
          "prompt": "كم رقم فيل فودين مع مانشستر سيتي في موسم الثلاثية 2022-23؟",
          "correctValue": 47,
          "slider": {
            "min": 1,
            "max": 99,
            "step": 1,
            "unit": "رقم القميص"
          }
        },
        {
          "key": "ls-messi30",
          "variant": "shirt",
          "difficulty": "easy",
          "brief": "Messi wore 30 at PSG. (sources in content-sources/football/football-legends/legend-numbers.json). Text question, no picture.",
          "subject": [
            "Lionel Messi",
            "PSG 2021"
          ],
          "readings": [
            {
              "source": "Sportskeeda",
              "url": "https://www.sportskeeda.com/football/5-famous-footballers-took-strange-jersey-numbers-messi-ronaldinho/2",
              "quote": "Many have argued that Messi's decision to wear the number 30 jersey represents his emotional attachment to his boyhood club."
            },
            {
              "source": "90min",
              "url": "https://www.90min.com/posts/strangest-shirt-numbers-football-history-donnarumma-ronaldo-messi",
              "quote": "Seeing Messi in anything but a Barcelona shirt is strange enough on the eye, so to add in the fact that he is now wearing number 30 for Paris Saint-Germain is even worse."
            },
            {
              "source": "FourFourTwo",
              "url": "https://www.fourfourtwo.com/features/the-most-iconic-player-to-wear-every-shirt-number",
              "quote": "In case you're wondering Lionel Messi apparently originally had the No.30 jersey at Barcelona because Ronaldinho was No.10 and Deco was No.20: the three big playmakers all a multiple of 10. When PSG signed the little genius with a squad already stacked in 2021, however, there was only one number he was going to take."
            }
          ],
          "prompt": "كم كان رقم ميسي في باريس سان جيرمان؟",
          "correctValue": 30,
          "slider": {
            "min": 1,
            "max": 99,
            "step": 1,
            "unit": "رقم القميص"
          }
        },
        {
          "key": "ls-terry",
          "variant": "shirt",
          "difficulty": "medium",
          "brief": "John Terry wore 26 at Chelsea. (sources in content-sources/football/football-legends/legend-numbers.json). Text question, no picture.",
          "subject": [
            "John Terry",
            "Chelsea"
          ],
          "readings": [
            {
              "source": "Sports Illustrated",
              "url": "https://www.si.com/soccer/why-emiliano-martinez-discarded-john-terry-26-jersey-one-game",
              "quote": "All 717 of Terry’s senior appearances for Chelsea came with the iconic No. 26 on his back."
            },
            {
              "source": "FourFourTwo",
              "url": "https://www.fourfourtwo.com/features/the-most-iconic-player-to-wear-every-shirt-number",
              "quote": "No.26: John Terry"
            }
          ],
          "prompt": "كم كان رقم جون تيري في تشيلسي؟",
          "correctValue": 26,
          "slider": {
            "min": 1,
            "max": 99,
            "step": 1,
            "unit": "رقم القميص"
          }
        },
        {
          "key": "ls-beckham",
          "variant": "shirt",
          "difficulty": "easy",
          "brief": "David Beckham wore 23 at Real Madrid. (sources in content-sources/football/football-legends/legend-numbers.json). Text question, no picture.",
          "subject": [
            "David Beckham",
            "Real Madrid 2003"
          ],
          "readings": [
            {
              "source": "ESPN Deportes (Spanish)",
              "url": "https://espndeportes.espn.com/futbol/nota/_/id/8140408/michael-jordan-y-otros-secretos-detras-de-los-numeros-mas-inusuales-en-el-futbol",
              "quote": "Beckham también vistió la camiseta número 23 durante su estancia con el LA Galaxy, antes de cambiar al 32 durante sus cesiones posteriores al AC Milan y Paris Saint-Germain."
            },
            {
              "source": "Squad Numbers",
              "url": "https://www.squadnumbers.com/?p=7056",
              "quote": "Manchester City haven’t assigned it as a squad number since the unfortunate passing of Marc Vivien Foe in 2003; later that year, David Beckham took on 23 when he moved to Real Madrid, taking inspiration from Michael Jordan, and the number came to be as strongly associated with him as the number 7."
            },
            {
              "source": "FourFourTwo",
              "url": "https://www.fourfourtwo.com/features/the-most-iconic-player-to-wear-every-shirt-number",
              "quote": "No.23: David Beckham"
            }
          ],
          "prompt": "بيكهام راح ريال مدريد والـ7 عند راؤول. كم رقم اختار؟",
          "correctValue": 23,
          "slider": {
            "min": 1,
            "max": 99,
            "step": 1,
            "unit": "رقم القميص"
          }
        },
        {
          "key": "ls-schweini",
          "variant": "shirt",
          "difficulty": "medium",
          "brief": "Schweinsteiger wore 31 at Bayern Munich. (sources in content-sources/football/football-legends/legend-numbers.json). Text question, no picture.",
          "subject": [
            "Bastian Schweinsteiger",
            "Bayern"
          ],
          "readings": [
            {
              "source": "ESPN",
              "url": "https://africa.espn.com/football/story/_/id/37424612/bayern-retire-schweinsteiger-31-jersey-says-hitzfeld",
              "quote": "Bastian Schweinsteiger No. 31 Bayern jersey should be retired - Hitzfeld"
            },
            {
              "source": "FourFourTwo",
              "url": "https://www.fourfourtwo.com/features/the-most-iconic-player-to-wear-every-shirt-number",
              "quote": "No.31: Bastien Schweinsteiger"
            }
          ],
          "prompt": "كم كان رقم شفاينشتايغر في بايرن ميونخ؟",
          "correctValue": 31,
          "slider": {
            "min": 1,
            "max": 99,
            "step": 1,
            "unit": "رقم القميص"
          }
        },
        {
          "key": "ls-drogba",
          "variant": "shirt",
          "difficulty": "hard",
          "brief": "Didier Drogba wore 15 in his first Chelsea seasons. (sources in content-sources/football/football-legends/legend-numbers.json). Text question, no picture.",
          "subject": [
            "Didier Drogba",
            "Chelsea 2004"
          ],
          "readings": [
            {
              "source": "90min",
              "url": "https://www.90min.com/posts/chelsea-most-iconic-shirt-numbers",
              "quote": "Didier Drogba enjoyed an immediate scoring uptick once he swapped 15 for 11 | Ian Walton/GettyImages"
            },
            {
              "source": "Last Word on Sports",
              "url": "https://lastwordonsports.com/football/2025/08/06/best-chelsea-players-number-15-jersey/",
              "quote": "While his more iconic moments came with a different number on his back, Didier Drogba initially wore the number 15 jersey and is eligible for this list."
            }
          ],
          "prompt": "دروغبا ما بدأ بالـ11 في تشيلسي. كم كان رقمه أول ما جا؟",
          "correctValue": 15,
          "slider": {
            "min": 1,
            "max": 99,
            "step": 1,
            "unit": "رقم القميص"
          }
        },
        {
          "key": "ls-mahrez",
          "variant": "shirt",
          "difficulty": "medium",
          "brief": "Riyad Mahrez wore 26 at Manchester City. (sources in content-sources/football/football-legends/legend-numbers.json). Text question, no picture.",
          "subject": [
            "Riyad Mahrez",
            "Manchester City"
          ],
          "readings": [
            {
              "source": "ESPN",
              "url": "https://global.espn.com/football/story/_/id/37558039/manchester-city-sign-riyad-mahrez-leicester-city-club-record-deal",
              "quote": "Mahrez, 27, moved for a fee of £60 million -- a club record for Man City -- after undergoing a medical and will wear the No. 26 shirt."
            },
            {
              "source": "Trivela (Portuguese)",
              "url": "https://trivela.com.br/inglaterra/por-que-savinho-escolheu-o-numero-26-no-manchester-city/",
              "quote": "Destaque do Girona e da Seleção Brasileira, Savinho escolheu a camisa 26 do City, que já foi de Riyad Mahrez, ídolo do brasileiro."
            }
          ],
          "prompt": "كم كان رقم رياض محرز في مانشستر سيتي؟",
          "correctValue": 26,
          "slider": {
            "min": 1,
            "max": 99,
            "step": 1,
            "unit": "رقم القميص"
          }
        },
        {
          "key": "lc-lewa5",
          "variant": "small-count",
          "difficulty": "medium",
          "brief": "Lewandowski scored 5 goals in nine minutes against Wolfsburg. (sources in content-sources/football/football-legends/legend-numbers.json). Text question, no picture.",
          "subject": [
            "Robert Lewandowski",
            "2015"
          ],
          "readings": [
            {
              "source": "Al Jazeera",
              "url": "https://www.aljazeera.com/sports/2015/9/22/bayerns-lewandowski-scores-five-goals-in-nine-minutes",
              "quote": "Bayern Munich substitute Robert Lewandowski single-handedly obliterated VfL Wolfsburg by scoring five times in nine minutes, including the league’s fastest hat-trick, as the champions crushed their rivals 5-1 to extend their perfect Bundesliga start to six wins."
            },
            {
              "source": "Sports Illustrated",
              "url": "https://www.si.com/soccer/2015/09/22/robert-lewandowski-five-goals-bayern-munich-wolfsburg-video",
              "quote": "Lewandowski scored an incredible five goals in nine minutes after coming in as a halftime substitute, seizing control for Bayern in stunning fashion by tallying in the 51st, 52nd, 55th, 57th and 60th minutes of an eventual 5-1 win."
            }
          ],
          "prompt": "ليفاندوفسكي نزل احتياط قدام فولفسبورغ في 2015 وسجل 5 أهداف. كم دقيقة بين الأول والخامس؟",
          "correctValue": 9,
          "slider": {
            "min": 1,
            "max": 30,
            "step": 1,
            "unit": "دقيقة"
          }
        },
        {
          "key": "bn-evra",
          "variant": "small-count",
          "difficulty": "medium",
          "brief": "Luis Suárez was banned for 8 matches for abusing Evra. (sources in content-sources/football/football-legends/legend-numbers.json). Text question, no picture.",
          "subject": [
            "Luis Suárez",
            "Patrice Evra",
            "2011"
          ],
          "readings": [
            {
              "source": "Sky Sports",
              "url": "https://www.skysports.com/football/news/7774218/rogues-gallery",
              "quote": "The Liverpool striker was banned for eight matches and fined £40,000 by the Football Association for racially abusing Manchester United defender Patrice Evra earlier this season."
            },
            {
              "source": "WhatCulture",
              "url": "https://whatculture.com/sport/10-notorious-long-bans-football-history",
              "quote": "For the racial abuse, he was slapped with an eight-match ban from the FA, but that wasn't the only incident of note Suarez had with a Premier League opponent, as in April 2013, Branislav Ivanovic became the second player to feel the cold, hard edge of Suarez's teeth."
            }
          ],
          "prompt": "كم مباراة انوقف سواريز بعد قضية إيفرا في 2011؟",
          "correctValue": 8,
          "slider": {
            "min": 1,
            "max": 30,
            "step": 1,
            "unit": "مباراة"
          }
        },
        {
          "key": "bn-dicanio",
          "variant": "small-count",
          "difficulty": "hard",
          "brief": "Paolo Di Canio was banned for 11 matches for pushing Paul Alcock. (sources in content-sources/football/football-legends/legend-numbers.json). Text question, no picture.",
          "subject": [
            "Paolo Di Canio",
            "1998"
          ],
          "readings": [
            {
              "source": "Khel Now",
              "url": "https://khelnow.com/football/2023-04-world-football-longest-bans-english-football-history",
              "quote": "Paolo Di Canio, who was banned for eleven games in 1998 for pushing a referee, is ranked tenth."
            },
            {
              "source": "ESPN",
              "url": "https://global.espn.com/football/story/_/id/37637360/fulhams-aleksandar-mitrovic-handed-eight-game-ban-pushing-referee",
              "quote": "Former Sheffield Wednesday forward Paulo Di Canio was banned for 11 games after shoving referee Paul Alcock to the ground during a Premier League match in 1998."
            },
            {
              "source": "FourFourTwo",
              "url": "https://www.fourfourtwo.com/features/the-most-eccentric-characters-in-football",
              "quote": "A proper Premier League madman, Paolo Di Canio gained notoriety for his shove on referee Paul Alcock during his Sheffield Wednesday days (ok, Alcock made a right meal of it, but Di Canio still got an 11-match ban)."
            }
          ],
          "prompt": "لاعب دف الحكم بول ألكوك وطيّحه على الأرض في 1998. كم مباراة وقّفوه؟",
          "correctValue": 11,
          "slider": {
            "min": 1,
            "max": 30,
            "step": 1,
            "unit": "مباراة"
          }
        },
        {
          "key": "bn-barton",
          "variant": "small-count",
          "difficulty": "hard",
          "brief": "Joey Barton was banned for 12 matches after the 2012 match at Manchester City. (sources in content-sources/football/football-legends/legend-numbers.json). Text question, no picture.",
          "subject": [
            "Joey Barton",
            "2012"
          ],
          "readings": [
            {
              "source": "Sky Sports",
              "url": "https://www.skysports.com/football/news/7774218/rogues-gallery",
              "quote": "After Joey Barton's 12-match ban, Sky Sports looks at some of the game's longest suspensions."
            },
            {
              "source": "ESPN",
              "url": "https://global.espn.com/football/story/_/id/37637746/english-footballs-longest-bans-suarez-cantona-eclipse-mitrovics-8-game-suspension",
              "quote": "Barton has a catalogue of misdemeanours to choose from -- including a 12-game ban for violent conduct he received in 2012 after his red card for QPR at Manchester City on the day Sergio Aguero's late goal dramatically sealed the Premier League title."
            },
            {
              "source": "WhatCulture",
              "url": "https://whatculture.com/sport/10-notorious-long-bans-football-history",
              "quote": "Joey Barton - 12 Games"
            }
          ],
          "prompt": "كم مباراة انوقف جوي بارتون بعد جنونه في مباراة هدف أغويرو 2012؟",
          "correctValue": 12,
          "slider": {
            "min": 1,
            "max": 30,
            "step": 1,
            "unit": "مباراة"
          }
        },
        {
          "key": "bn-mitrovic",
          "variant": "small-count",
          "difficulty": "hard",
          "brief": "Aleksandar Mitrović was banned for 8 matches for pushing the referee in 2023. (sources in content-sources/football/football-legends/legend-numbers.json). Text question, no picture.",
          "subject": [
            "Aleksandar Mitrović",
            "2023"
          ],
          "readings": [
            {
              "source": "Sky Sports",
              "url": "https://www.skysports.com/football/news/12040/12838668/aleksandar-mitrovic-fulham-striker-handed-eight-game-ban-for-pushing-referee-chris-kavanagh",
              "quote": "Aleksandar Mitrovic has been handed an eight-game ban after pushing referee Chris Kavanagh in Fulham's FA Cup quarter-final defeat at Manchester United on March 19."
            },
            {
              "source": "ESPN",
              "url": "https://global.espn.com/football/story/_/id/37637746/english-footballs-longest-bans-suarez-cantona-eclipse-mitrovics-8-game-suspension",
              "quote": "Aleksandar Mitrovic faced the consequences of his baffling actions this week after the Fulham striker was handed a hefty eight-game ban for pushing the referee during his side's recent FA Cup defeat against Manchester United."
            }
          ],
          "prompt": "كم مباراة انوقف ميتروفيتش، مهاجم الهلال بعدها، لما دف الحكم في 2023؟",
          "correctValue": 8,
          "slider": {
            "min": 1,
            "max": 30,
            "step": 1,
            "unit": "مباراة"
          }
        },
        {
          "key": "bn-bakkal",
          "variant": "small-count",
          "difficulty": "hard",
          "brief": "Luis Suárez was banned for 7 matches for biting Bakkal. (sources in content-sources/football/football-legends/legend-numbers.json). Text question, no picture.",
          "subject": [
            "Luis Suárez",
            "Otman Bakkal",
            "2010"
          ],
          "readings": [
            {
              "source": "FourFourTwo",
              "url": "https://fourfourtwo.com/news/suarez-handed-seven-match-ban-biting",
              "quote": "ROTTERDAM- Ajax Amsterdam's Uruguay striker Luis Suarez has been banned for seven matches after biting PSV Eindhoven's Otman Bakkal on the shoulder in their league match on Saturday, the Dutch FA (KNVB) said."
            },
            {
              "source": "DutchNews.nl",
              "url": "https://www.dutchnews.nl/2010/11/suarez_suspended_for_seven_lea/",
              "quote": "The Dutch football association has suspended Ajax captain Luiz Suarez for seven matches for biting a PSV player during Saturday’s 0-0 dual."
            }
          ],
          "prompt": "كم مباراة انوقف سواريز بعد أول عضة له، مع أياكس؟",
          "correctValue": 7,
          "slider": {
            "min": 1,
            "max": 30,
            "step": 1,
            "unit": "مباراة"
          }
        },
        {
          "key": "bn-pepe",
          "variant": "small-count",
          "difficulty": "medium",
          "brief": "Pepe was banned for 10 matches for kicking Casquero in 2009. (sources in content-sources/football/football-legends/legend-numbers.json). Text question, no picture.",
          "subject": [
            "Pepe",
            "2009"
          ],
          "readings": [
            {
              "source": "Sky Sports",
              "url": "https://www.skysports.com/football/news/5233779/pepe-handed-10-game-ban",
              "quote": "Real Madrid defender Pepe has been banned for 10 matches following his sending-off against Getafe."
            },
            {
              "source": "WhatCulture",
              "url": "https://whatculture.com/sport/10-notorious-long-bans-football-history",
              "quote": "Back in 2009, Pepe picked up an astonishing ten-match ban for a pretty disgraceful incident with several Getafe players during a La Liga match."
            },
            {
              "source": "RTÉ",
              "url": "https://www.rte.ie/sport/soccer/2009/0424/248289-pepe/",
              "quote": "Real Madrid defender Pepe has been handed a 10-match ban by Spain's Competition Committee following his actions in Tuesday's 3-2 win over Getafe."
            }
          ],
          "prompt": "كم مباراة انوقف بيبي لما ركل لاعب خيتافي في 2009؟",
          "correctValue": 10,
          "slider": {
            "min": 1,
            "max": 30,
            "step": 1,
            "unit": "مباراة"
          }
        },
        {
          "key": "lc-messi91",
          "variant": "big-count",
          "difficulty": "medium",
          "brief": "Messi scored 91 goals in 2012. (sources in content-sources/football/football-legends/legend-numbers.json). Text question, no picture.",
          "subject": [
            "Lionel Messi",
            "2012"
          ],
          "readings": [
            {
              "source": "ESPN",
              "url": "https://www.espn.com/soccer/story/_/id/37387746/recapping-messi-record-breaking-2012",
              "quote": "Messi scored 78 of his 91 goals inside the penalty area, including 14 penalties."
            },
            {
              "source": "Sports Illustrated",
              "url": "https://www.si.com/soccer/players-most-goals-calendar-year-ranked",
              "quote": "In 2012, he produced an extraordinary 91 goals for both FC Barcelona (79) and Argentina (12)."
            }
          ],
          "prompt": "كم هدف سجل ميسي في سنة 2012 لحالها؟",
          "correctValue": 91,
          "slider": {
            "min": 1,
            "max": 150,
            "step": 1,
            "unit": "هدف"
          }
        },
        {
          "key": "lc-arsenal49",
          "variant": "big-count",
          "difficulty": "medium",
          "brief": "Arsenal went 49 league matches unbeaten. (sources in content-sources/football/football-legends/legend-numbers.json). Text question, no picture.",
          "subject": [
            "Arsenal Invincibles"
          ],
          "readings": [
            {
              "source": "Irish Examiner",
              "url": "https://www.irishexaminer.com/sport/soccer/arid-30808507.html",
              "quote": "Arsenal, Fabregas' former club, saw their 49-game unbeaten run come to an end at Old Trafford in October 2004 and a clash in the tunnel followed."
            },
            {
              "source": "theScore",
              "url": "https://www.thescore.com/epl/news/1347935",
              "quote": "The event itself was a typically bruising encounter between Manchester United and Arsenal, with the former prevailing 2-0 that ended the Gunners' record 49-game unbeaten streak."
            },
            {
              "source": "Sky Sports",
              "url": "https://www.skysports.com/football/news/11670/11067044/cesc-fabregas-confirms-he-threw-pizza-at-sir-alex-ferguson-during-2004-battle-of-the-buffet",
              "quote": "The Chelsea midfielder had long been suspected as the culprit in 2004 after Manchester United had beaten Arsenal 2-0 to end their 49-game unbeaten Premier League run and he has confessed on Sky One's A League Of Their Own."
            }
          ],
          "prompt": "كم مباراة ورا بعض لعبها أرسنال في الدوري بدون خسارة في أيام «اللي ما ينهزمون»؟",
          "correctValue": 49,
          "slider": {
            "min": 1,
            "max": 150,
            "step": 1,
            "unit": "مباراة"
          }
        },
        {
          "key": "lc-cantona120",
          "variant": "big-count",
          "difficulty": "hard",
          "brief": "Eric Cantona did 120 hours of community service. (sources in content-sources/football/football-legends/legend-numbers.json). Text question, no picture.",
          "subject": [
            "Eric Cantona",
            "1995"
          ],
          "readings": [
            {
              "source": "90min",
              "url": "https://www.90min.com/posts/the-biggest-bans-in-football-history",
              "quote": "That soon changed to 120 hours of community service."
            },
            {
              "source": "Listverse",
              "url": "https://listverse.com/2022/03/29/top-10-weirdest-things-to-have-happened-in-football/",
              "quote": "After a lengthy investigation, he was banned for eight months and forced to serve 120 hours of community service."
            },
            {
              "source": "FourFourTwo",
              "url": "https://www.fourfourtwo.com/features/longest-bans-in-english-football-history-suspensions",
              "quote": "As well as being suspended from football for nine months by the FA, Cantona was also ordered to complete 120 hours of community service."
            }
          ],
          "prompt": "كم ساعة خدمة مجتمع حكموا على كانتونا بعد الركلة الطايرة؟",
          "correctValue": 120,
          "slider": {
            "min": 1,
            "max": 150,
            "step": 1,
            "unit": "ساعة"
          }
        },
        {
          "key": "lc-r9-barca",
          "variant": "big-count",
          "difficulty": "hard",
          "brief": "Ronaldo scored 47 goals in his only Barcelona season. (sources in content-sources/football/football-legends/legend-numbers.json). Text question, no picture.",
          "subject": [
            "Ronaldo",
            "Barcelona 1996-97"
          ],
          "readings": [
            {
              "source": "FourFourTwo",
              "url": "https://fourfourtwo.com/features/year-zero-making-ronaldo-barcelona-199697",
              "quote": "The numbers from Ronaldo's year in Barcelona might be enough for you: 47 goals in 49 games, 34 in 37 league appearances."
            },
            {
              "source": "FC Barcelona",
              "url": "https://fcbarcelona.com/en/news/1144618/legendary-goals-ronaldo",
              "quote": "That year he netted 47 goals in 51 matches."
            }
          ],
          "prompt": "رونالدو البرازيلي لعب مع برشلونة موسم واحد بس. كم هدف سجل فيه بكل البطولات؟",
          "correctValue": 47,
          "slider": {
            "min": 1,
            "max": 150,
            "step": 1,
            "unit": "هدف"
          }
        },
        {
          "key": "lc-totti25",
          "variant": "career-end",
          "difficulty": "medium",
          "brief": "Francesco Totti played 25 seasons for Roma. (sources in content-sources/football/football-legends/legend-numbers.json). Text question, no picture.",
          "subject": [
            "Francesco Totti",
            "Roma"
          ],
          "readings": [
            {
              "source": "KSL, Associated Press",
              "url": "https://www.ksl.com/article/44418801",
              "quote": "Francesco Totti bid an emotional farewell to Roma after a remarkable 25-season career with his hometown club on Sunday, contributing to a 3-2 win over Genoa in Serie A that secured the Giallorossi a spot in the Champions League."
            },
            {
              "source": "AS Roma",
              "url": "https://www.asroma.com/en/news/61162/summary_large_image",
              "quote": "On Sunday 28 May 2017, Francesco Totti played his 786th and final game for AS Roma, bringing to a close an unforgettable 25-year, one-club career."
            }
          ],
          "prompt": "توتي ما لعب لنادي غير روما. كم موسم كمّل معهم؟",
          "correctValue": 25,
          "slider": {
            "min": 15,
            "max": 60,
            "step": 1,
            "unit": "موسم"
          }
        },
        {
          "key": "rt-cantona",
          "variant": "career-end",
          "difficulty": "medium",
          "brief": "Eric Cantona retired at 30. (sources in content-sources/football/football-legends/legend-numbers.json). Text question, no picture.",
          "subject": [
            "Eric Cantona",
            "1997"
          ],
          "readings": [
            {
              "source": "Bleacher Report",
              "url": "https://bleacherreport.com/articles/1051005-25-footballers-who-retired-too-early",
              "quote": "French midfielder Eric Cantona retired in 1997 at age 30 while still at the absolute height of his game."
            },
            {
              "source": "Sportskeeda",
              "url": "https://sportskeeda.com/football/footballers-unusual-jobs",
              "quote": "Cantona eventually grew tired of the off-the-field restraint that football demanded of players and retired from the game at the age of 30 to pursue a career as a full-time actor."
            }
          ],
          "prompt": "كانتونا اعتزل فجأة وهو في قمته مع مانشستر يونايتد. كم كان عمره؟",
          "correctValue": 30,
          "slider": {
            "min": 15,
            "max": 60,
            "step": 1,
            "unit": "سنة"
          }
        },
        {
          "key": "rt-hazard",
          "variant": "career-end",
          "difficulty": "medium",
          "brief": "Eden Hazard retired at 32. (sources in content-sources/football/football-legends/legend-numbers.json). Text question, no picture.",
          "subject": [
            "Eden Hazard",
            "2023"
          ],
          "readings": [
            {
              "source": "Sky Sports",
              "url": "https://www.skysports.com/football/news/11095/12981538/eden-hazard-former-chelsea-and-real-madrid-forward-announces-retirement-from-football-aged-32",
              "quote": "Former Chelsea and Real Madrid forward Eden Hazard has announced his retirement from football at the age of 32."
            },
            {
              "source": "ESPN",
              "url": "https://global.espn.com/football/story/_/id/38621208/real-madrid-chelsea-forward-eden-hazard-retires-football",
              "quote": "Eden Hazard announced his retirement from professional football on Tuesday at the age of 32, bringing an end to his 16-year career."
            }
          ],
          "prompt": "كم كان عمر هازارد لما أعلن اعتزاله بعد ما خلّص مع ريال مدريد؟",
          "correctValue": 32,
          "slider": {
            "min": 15,
            "max": 60,
            "step": 1,
            "unit": "سنة"
          }
        },
        {
          "key": "rt-giggs",
          "variant": "career-end",
          "difficulty": "medium",
          "brief": "Ryan Giggs retired at 40. (sources in content-sources/football/football-legends/legend-numbers.json). Text question, no picture.",
          "subject": [
            "Ryan Giggs",
            "2014"
          ],
          "readings": [
            {
              "source": "The Christian Science Monitor",
              "url": "https://csmonitor.com/World/Latest-News-Wires/2014/0520/Ryan-Giggs-retires-after-23-years-with-Manchester-United",
              "quote": "\"For me, today is new chapter filled with many emotions — immense pride, sadness, but most of all, excitement towards the future,\" the 40-year-old Giggs said."
            },
            {
              "source": "NBC Sports",
              "url": "https://www.nbcsports.com/soccer/news/giggs-retires-issues-open-letter-to-fans-a-look-back-at-a-legend",
              "quote": "Ryan Giggs will not be a player-assistant, as the 40-year-old Manchester United legend is retiring after a storied career saw him shower the club in honors while accumulating a great deal of individual recognition as well."
            }
          ],
          "prompt": "كم كان عمر رايان غيغز لما اعتزل اللعب في 2014؟",
          "correctValue": 40,
          "slider": {
            "min": 15,
            "max": 60,
            "step": 1,
            "unit": "سنة"
          }
        },
        {
          "key": "rt-ibra",
          "variant": "career-end",
          "difficulty": "medium",
          "brief": "Zlatan Ibrahimović retired at 41. (sources in content-sources/football/football-legends/legend-numbers.json). Text question, no picture.",
          "subject": [
            "Zlatan Ibrahimović",
            "2023"
          ],
          "readings": [
            {
              "source": "GOAL",
              "url": "https://www.goal.com/en-in/news/zlatan-ibrahimovic-announces-retirement-41-emotional-speech-after-ac-milan/blt1838d16f323ece49",
              "quote": "Milan icon Zlatan Ibrahimovic has announced his retirement from football at the age of 41."
            },
            {
              "source": "World Soccer Talk",
              "url": "https://worldsoccertalk.com/news/notable-players-to-retire-in-2023-ibra-bale-and-hazard-20231227-WST-479835.html",
              "quote": "Zlatan Ibrahimovic, at 41 years old, announced his retirement from AC Milan before the last game of the 2022–23 season against Hellas Verona."
            }
          ],
          "prompt": "كم كان عمر زلاتان إبراهيموفيتش لما ودّع الكورة في سان سيرو 2023؟",
          "correctValue": 41,
          "slider": {
            "min": 15,
            "max": 60,
            "step": 1,
            "unit": "سنة"
          }
        },
        {
          "key": "rt-buffon",
          "variant": "career-end",
          "difficulty": "medium",
          "brief": "Gianluigi Buffon retired at 45. (sources in content-sources/football/football-legends/legend-numbers.json). Text question, no picture.",
          "subject": [
            "Gianluigi Buffon",
            "2023"
          ],
          "readings": [
            {
              "source": "Sports Illustrated",
              "url": "https://www.si.com/soccer/oldest-soccer-players-past-present",
              "quote": "Some of the other most famous examples of soccer players who extended their careers well beyond the norm include Paolo Maldini, who retired at 41 after over two decades at AC Milan, and Gianluigi Buffon, who finally hung up his gloves at 45."
            },
            {
              "source": "FOX Sports",
              "url": "https://foxsports.com/stories/soccer/legendary-italy-juventus-goalkeeper-gianluigi-buffon-retires-from-soccer-at-age-45",
              "quote": "At age 45 and after a career that included a World Cup title with Italy, a long list of trophies with Juventus and many years when he was considered among the best goalkeepers in soccer, Gianluigi Buffon announced his retirement on Wednesday."
            }
          ],
          "prompt": "كم كان عمر بوفون لما علّق القفازات في 2023؟",
          "correctValue": 45,
          "slider": {
            "min": 15,
            "max": 60,
            "step": 1,
            "unit": "سنة"
          }
        },
        {
          "key": "rt-matthews",
          "variant": "career-end",
          "difficulty": "hard",
          "brief": "Stanley Matthews played until 50. (sources in content-sources/football/football-legends/legend-numbers.json). Text question, no picture.",
          "subject": [
            "Stanley Matthews",
            "1965"
          ],
          "readings": [
            {
              "source": "FourFourTwo",
              "url": "https://www.fourfourtwo.com/features/footballers-who-played-into-their-40s",
              "quote": "Stanley Matthews did not only play into his 40s, he carried on until the age of 50, eventually hanging up his boots in 1965 following a second spell at Stoke City."
            },
            {
              "source": "Sportskeeda",
              "url": "https://www.sportskeeda.com/football/football-10-stars-who-retired-from-football-too-early",
              "quote": "Even more of a novelty are theplayers who pushed their playing days close to 50, much like Englands Sir Stanley Matthews did when he played his final professional match just five days after his half-century birthday.The game has changed so much between then and now."
            }
          ],
          "prompt": "ستانلي ماثيوز، أول فايز بالكرة الذهبية، كم كان عمره في آخر مباراة له بالدوري الإنجليزي؟",
          "correctValue": 50,
          "slider": {
            "min": 15,
            "max": 60,
            "step": 1,
            "unit": "سنة"
          }
        }
      ]
    }
  ]
}
```