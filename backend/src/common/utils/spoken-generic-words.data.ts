/**
 * Words that say what kind of thing a name is, where it is from, or a first
 * name many people carry. One of them alone is never the whole name: «ريال» is
 * not «ريال مدريد», «سلحفاة» is not «السلحفاة الخضراء».
 *
 * Used for speech only, and only to refuse. Written as people write them; the
 * matcher folds them. A word missing here is also refused when it is short,
 * ordinary Arabic, or in another answer of the pool (`distinctiveWords`).
 */
export const GENERIC_NAME_WORDS: readonly string[] = `
عبدالله عبدالرحمن عبدالعزيز عبدالمجيد عبدالكريم عبدالرحيم عبدالحليم عبدالمحسن
عبدالحسين عبدالرب ابوبكر ابراهيم اسماعيل سليمان ياسمين
روبرتو ليوناردو اليخاندرو انطونيو انتونيو فرناندو الكساندر سيرجيو ماركو ماريو
مايكل ميخائيل كريستيان كريستوفر كريستين كاترين كاثرين جوليا جورجيو جوزيه خوسيه
دانيال دانييل دانيلو غابرييل جابرييل صامويل ادواردو ريكاردو روبيرتو اليساندرو
جيوفاني جوناثان فيكتوريا فيكتور نيكولاس نيكولا جينيفر جيسيكا اوليفيا اوليفر
انجلينا انجيلينا تايلور سيلينا ماريا فرانشيسكو فرانسيسكو اندريا
michael roberto leonardo alejandro alexander antonio fernando sergio christian
christopher christina catherine katherine giovanni jonathan victoria nicholas
jennifer jessica gabriel samuel eduardo ricardo alessandro francesco francisco
olivia oliver angelina taylor selena abdullah abdulrahman abdulaziz mohammed
mohammad muhammad ibrahim robert william charles richard thomas daniel matthew
anthony patrick edward george joseph benjamin elizabeth
يونايتد سيتي اتلتيكو اتليتكو اتحاد مانشستر ليفربول نيوكاسل ميلان ميلانو مدريد
برشلونه لشبونه ميونيخ ميونخ دورتموند مرسيليا باريس لندن نيويورك ميامي شيكاغو
طوكيو اوساكا ريودي جانيرو جانيرو بوينس كاليدونيا سبورتينج سبورتنج سبورتينغ
سبورتينق رياضيات منتخب اكاديميه
united athletic atletico sporting manchester liverpool newcastle milano madrid
barcelona lisbon munich dortmund marseille london chicago academy olympique
america american africa european national international republic kingdom
سلحفاه تمساح ثعبان افعي عقرب خنفساء فراشه عنكبوت طاووس حمامه عصفور ببغاء دولفين
اخطبوط قنديل حيوان غوريلا جوريلا شامبانزي ديناصور كنغر خفاش سنجاب قرش زواحف
turtle tortoise crocodile alligator scorpion butterfly spider dolphin octopus
jellyfish elephant monkey gorilla chimpanzee dinosaur kangaroo squirrel dragon
penguin leopard panther
بيتزا برجر برغر بيرغر بيرجر بيرقر شاورما ساندويتش ساندوتش سندويش مكرونه معكرونه
باستا شوربه شوربا حساء سلطه بسكويت بسكوت شوكولاته شوكولا شوكولاته ايسكريم
ايس كريم كرواسون دونات فطيره عصير قهوه كابتشينو كابوتشينو بطاطس بطاطا فاصوليا
كيكه كوكيز مشروب صلصه
burger shawarma sandwich macaroni noodles chocolate biscuit croissant chicken
coffee cappuccino potato cookies cheesecake sausage
هوتيل موسيقي موسيقا اوركسترا سيمفونيه تلفزيون تليفزيون راديو سينما فيديو
كومبيوتر كمبيوتر تلفون تليفون بلايستيشن بلاي ستيشن نينتندو اكسبوكس
كابتن دكتور بروفيسور كولونيل جنرال سوبر ميجا اولتيميت سوبرمان
captain doctor professor colonel general super ultimate legend master spirit
playstation nintendo computer television machine soldier warrior fighter hunter
mission operation modern warfare island castle garden gardens street tower
palace mountain station museum building bridge temple stadium restaurant
ملعب استاد ستاديوم متحف برج جزيره جزر جبال قلعه حديقه ميدان مطار شلالات بحيره
مدينه مسجد كاتدرائيه بحيرات صحراء اهرامات
summer winter spring autumn morning midnight tonight tomorrow yesterday
forever nothing something everything someone anyone another without beautiful
ديفيد دييغو دييجو رونالد دونالد هارولد فيكتور لويجي ماريا فلاديمير جورج سباستيان
جونسون johnson
david diego ronald donald harold victor viktor luigi maria vladimir
اوروبا افريقيا اسيا امريكا رمضان مليون دقيقه زمان زماني فوتبول سيستم بروجكت
كومباني كمباني شامبيونز تشامبيونز شمبيونز ستارز ارينا كازينو داونتاون
europe eastern western northern southern ramadan million minute football sports
system project company corporation champions league stars arena casino downtown
desert dreams tactical defending finishing timing sector ancient blades smile
كراميل سينامون كاتشب مايونيز فلافل سبانش فرنش رينبو سربرايز كلاسيك اوريجينال
caramel cinnamon ketchup mayonnaise falafel spanish french rainbow surprise
mushroom shrimp vegetable grilled pudding
little perfect special original classic electric diamond silver golden orange
purple yellow number problem question girlfriend boyfriend friend children
`
  .split(/\s+/)
  .filter(Boolean);
