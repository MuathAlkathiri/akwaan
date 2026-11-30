/**
 * The squad each World Cup winner took to the tournament.
 *
 * Two layers, deliberately apart. `latin` is the record: every name exactly as
 * the tournament's own squad list gives it, complete, from one source per
 * edition. `ar` is a display choice — how an Arabic commentator says the name —
 * and it is mine, not the source's, which is why it is a separate field a
 * reviewer can read down and correct without touching the record.
 *
 * A card is drawn only from players that have an `ar`, because the composer
 * draws Arabic (Noto Kufi Arabic carries no Latin worth showing) and a
 * misspelt name on screen is a factual error in a Scope that takes none. An
 * edition with fewer than eleven named players is declined, never padded.
 *
 * Sources, one per edition, each the tournament's own squad article:
 *   1990 https://en.wikipedia.org/wiki/1990_FIFA_World_Cup_squads
 *   1994 https://en.wikipedia.org/wiki/Brazil_at_the_1994_FIFA_World_Cup
 *   1998 https://en.wikipedia.org/wiki/1998_FIFA_World_Cup_squads
 *   2002 https://en.wikipedia.org/wiki/Brazil_at_the_2002_FIFA_World_Cup
 *   2006 https://en.wikipedia.org/wiki/2006_FIFA_World_Cup_squads
 *   2010 https://en.wikipedia.org/wiki/2010_FIFA_World_Cup_squads
 *   2014 https://en.wikipedia.org/wiki/2014_FIFA_World_Cup_squads
 *   2018 https://en.wikipedia.org/wiki/France_at_the_2018_FIFA_World_Cup
 *   2022 https://en.wikipedia.org/wiki/2022_FIFA_World_Cup_squads
 */

export interface SquadPlayer {
  /** The name as the squad list gives it. The record. */
  latin: string;
  /** How the picture should say it. Absent means this player is not drawn. */
  ar?: string;
}

export interface WorldCupSquad {
  /** The edition's year, which is also the answer to the year variant. */
  year: number;
  /** The host, in Arabic — the answer to the host variant. */
  host: string;
  /** False when the edition had more than one host, so that variant skips it. */
  singleHost: boolean;
  /** The winning side, in Arabic. Never drawn: it would be the giveaway. */
  champion: string;
  players: readonly SquadPlayer[];
}

export const WORLD_CUP_SQUADS: readonly WorldCupSquad[] = [
  {
    year: 1990,
    host: 'إيطاليا',
    singleHost: true,
    champion: 'ألمانيا الغربية',
    players: [
      { latin: 'Bodo Illgner', ar: 'بودو إيلغنر' },
      { latin: 'Stefan Reuter', ar: 'شتيفان رويتر' },
      { latin: 'Andreas Brehme', ar: 'أندرياس بريمه' },
      { latin: 'Jürgen Kohler', ar: 'يورغن كولر' },
      { latin: 'Klaus Augenthaler', ar: 'كلاوس أوغنتالر' },
      { latin: 'Guido Buchwald', ar: 'غيدو بوخفالد' },
      { latin: 'Pierre Littbarski', ar: 'بيير ليتبارسكي' },
      { latin: 'Thomas Häßler', ar: 'توماس هاسلر' },
      { latin: 'Rudi Völler', ar: 'رودي فولر' },
      { latin: 'Lothar Matthäus', ar: 'لوثار ماتيوس' },
      { latin: 'Frank Mill' },
      { latin: 'Raimond Aumann' },
      { latin: 'Karl-Heinz Riedle', ar: 'كارل هاينز ريدله' },
      { latin: 'Thomas Berthold', ar: 'توماس برتولد' },
      { latin: 'Uwe Bein' },
      { latin: 'Paul Steiner' },
      { latin: 'Andreas Möller', ar: 'أندرياس مولر' },
      { latin: 'Jürgen Klinsmann', ar: 'يورغن كلينسمان' },
      { latin: 'Hans Pflügler' },
      { latin: 'Olaf Thon' },
      { latin: 'Günter Hermann' },
      { latin: 'Andreas Köpke', ar: 'أندرياس كوبكه' },
    ],
  },
  {
    year: 1994,
    host: 'أمريكا',
    singleHost: true,
    champion: 'البرازيل',
    players: [
      { latin: 'Taffarel', ar: 'تافاريل' },
      { latin: 'Jorginho', ar: 'جورجينيو' },
      { latin: 'Ricardo Rocha' },
      { latin: 'Ronaldão' },
      { latin: 'Mauro Silva', ar: 'ماورو سيلفا' },
      { latin: 'Branco', ar: 'برانكو' },
      { latin: 'Bebeto', ar: 'بيبيتو' },
      { latin: 'Dunga', ar: 'دونغا' },
      { latin: 'Zinho', ar: 'زينيو' },
      { latin: 'Raí', ar: 'راي' },
      { latin: 'Romário', ar: 'روماريو' },
      { latin: 'Zetti' },
      { latin: 'Aldair', ar: 'ألدير' },
      { latin: 'Cafu', ar: 'كافو' },
      { latin: 'Márcio Santos', ar: 'مارسيو سانتوس' },
      { latin: 'Leonardo', ar: 'ليوناردو' },
      { latin: 'Mazinho', ar: 'مازينيو' },
      { latin: 'Paulo Sérgio' },
      { latin: 'Müller' },
      { latin: 'Ronaldo', ar: 'رونالدو' },
      { latin: 'Viola', ar: 'فيولا' },
      { latin: 'Gilmar' },
    ],
  },
  {
    year: 1998,
    host: 'فرنسا',
    singleHost: true,
    champion: 'فرنسا',
    players: [
      { latin: 'Bernard Lama', ar: 'برنار لاما' },
      { latin: 'Vincent Candela', ar: 'فينسنت كانديلا' },
      { latin: 'Bixente Lizarazu', ar: 'بيكسنتي ليزارازو' },
      { latin: 'Patrick Vieira', ar: 'باتريك فييرا' },
      { latin: 'Laurent Blanc', ar: 'لوران بلان' },
      { latin: 'Youri Djorkaeff', ar: 'يوري دجوركايف' },
      { latin: 'Didier Deschamps', ar: 'ديدييه ديشامب' },
      { latin: 'Marcel Desailly', ar: 'مارسيل ديسايي' },
      { latin: "Stéphane Guivarc'h", ar: 'ستيفان غيفارش' },
      { latin: 'Zinedine Zidane', ar: 'زين الدين زيدان' },
      { latin: 'Robert Pires', ar: 'روبير بيريس' },
      { latin: 'Thierry Henry', ar: 'تييري هنري' },
      { latin: 'Bernard Diomède' },
      { latin: 'Alain Boghossian' },
      { latin: 'Lilian Thuram', ar: 'ليليان تورام' },
      { latin: 'Fabien Barthez', ar: 'فابيان بارتيز' },
      { latin: 'Emmanuel Petit', ar: 'إيمانويل بيتي' },
      { latin: 'Frank Leboeuf', ar: 'فرانك لوبوف' },
      { latin: 'Christian Karembeu', ar: 'كريستيان كاريمبو' },
      { latin: 'David Trezeguet', ar: 'دافيد تريزيغيه' },
      { latin: 'Christophe Dugarry', ar: 'كريستوف دوغاري' },
      { latin: 'Lionel Charbonnier' },
    ],
  },
  {
    year: 2002,
    host: 'كوريا واليابان',
    singleHost: false,
    champion: 'البرازيل',
    players: [
      { latin: 'Marcos', ar: 'ماركوس' },
      { latin: 'Cafu', ar: 'كافو' },
      { latin: 'Lúcio', ar: 'لوسيو' },
      { latin: 'Roque Júnior', ar: 'روكي جونيور' },
      { latin: 'Edmílson', ar: 'إدميلسون' },
      { latin: 'Roberto Carlos', ar: 'روبرتو كارلوس' },
      { latin: 'Ricardinho' },
      { latin: 'Gilberto Silva', ar: 'جيلبرتو سيلفا' },
      { latin: 'Ronaldo', ar: 'رونالدو' },
      { latin: 'Rivaldo', ar: 'ريفالدو' },
      { latin: 'Ronaldinho', ar: 'رونالدينيو' },
      { latin: 'Dida', ar: 'ديدا' },
      { latin: 'Juliano Belletti', ar: 'بيليتي' },
      { latin: 'Ânderson Polga' },
      { latin: 'Kléberson', ar: 'كليبرسون' },
      { latin: 'Júnior', ar: 'جونيور' },
      { latin: 'Denílson', ar: 'دينيلسون' },
      { latin: 'Vampeta', ar: 'فامبيتا' },
      { latin: 'Juninho', ar: 'جونينيو' },
      { latin: 'Edílson', ar: 'إديلسون' },
      { latin: 'Luizão', ar: 'لويزاو' },
      { latin: 'Rogério Ceni', ar: 'روجيريو سيني' },
      { latin: 'Kaká', ar: 'كاكا' },
    ],
  },
  {
    year: 2006,
    host: 'ألمانيا',
    singleHost: true,
    champion: 'إيطاليا',
    players: [
      { latin: 'Gianluigi Buffon', ar: 'جيانلويجي بوفون' },
      { latin: 'Cristian Zaccardo' },
      { latin: 'Fabio Grosso', ar: 'فابيو غروسو' },
      { latin: 'Daniele De Rossi', ar: 'دانييلي دي روسي' },
      { latin: 'Fabio Cannavaro', ar: 'فابيو كانافارو' },
      { latin: 'Andrea Barzagli', ar: 'أندريا بارزالي' },
      { latin: 'Alessandro Del Piero', ar: 'أليساندرو ديل بييرو' },
      { latin: 'Gennaro Gattuso', ar: 'جينارو غاتوزو' },
      { latin: 'Luca Toni', ar: 'لوكا توني' },
      { latin: 'Francesco Totti', ar: 'فرانشيسكو توتي' },
      { latin: 'Alberto Gilardino', ar: 'ألبرتو جيلاردينو' },
      { latin: 'Angelo Peruzzi', ar: 'أنجيلو بيروتزي' },
      { latin: 'Alessandro Nesta', ar: 'أليساندرو نيستا' },
      { latin: 'Marco Amelia' },
      { latin: 'Vincenzo Iaquinta', ar: 'فينسينزو ياكوينتا' },
      { latin: 'Mauro Camoranesi', ar: 'ماورو كامورانيزي' },
      { latin: 'Simone Barone' },
      { latin: 'Filippo Inzaghi', ar: 'فيليبو إنزاغي' },
      { latin: 'Gianluca Zambrotta', ar: 'جيانلوكا زامبروتا' },
      { latin: 'Simone Perrotta', ar: 'سيموني بيروتا' },
      { latin: 'Andrea Pirlo', ar: 'أندريا بيرلو' },
      { latin: 'Massimo Oddo' },
      { latin: 'Marco Materazzi', ar: 'ماركو ماتيراتزي' },
    ],
  },
  {
    year: 2010,
    host: 'جنوب أفريقيا',
    singleHost: true,
    champion: 'إسبانيا',
    players: [
      { latin: 'Iker Casillas', ar: 'إيكر كاسياس' },
      { latin: 'Raúl Albiol', ar: 'راؤول ألبيول' },
      { latin: 'Gerard Piqué', ar: 'جيرارد بيكيه' },
      { latin: 'Carlos Marchena' },
      { latin: 'Carles Puyol', ar: 'كارلس بويول' },
      { latin: 'Andrés Iniesta', ar: 'أندريس إنييستا' },
      { latin: 'David Villa', ar: 'دافيد فيا' },
      { latin: 'Xavi', ar: 'تشافي' },
      { latin: 'Fernando Torres', ar: 'فيرناندو توريس' },
      { latin: 'Cesc Fàbregas', ar: 'سيسك فابريغاس' },
      { latin: 'Joan Capdevila', ar: 'خوان كابديفيلا' },
      { latin: 'Víctor Valdés', ar: 'فيكتور فالديس' },
      { latin: 'Juan Mata', ar: 'خوان ماتا' },
      { latin: 'Xabi Alonso', ar: 'تشابي ألونسو' },
      { latin: 'Sergio Ramos', ar: 'سيرجيو راموس' },
      { latin: 'Sergio Busquets', ar: 'سيرجيو بوسكيتس' },
      { latin: 'Álvaro Arbeloa', ar: 'ألفارو أربيلوا' },
      { latin: 'Pedro', ar: 'بيدرو' },
      { latin: 'Fernando Llorente', ar: 'فيرناندو يورينتي' },
      { latin: 'Javi Martínez', ar: 'خافي مارتينيز' },
      { latin: 'David Silva', ar: 'دافيد سيلفا' },
      { latin: 'Jesús Navas', ar: 'خيسوس نافاس' },
      { latin: 'Pepe Reina', ar: 'بيبي رينا' },
    ],
  },
  {
    year: 2014,
    host: 'البرازيل',
    singleHost: true,
    champion: 'ألمانيا',
    players: [
      { latin: 'Manuel Neuer', ar: 'مانويل نوير' },
      { latin: 'Kevin Großkreutz' },
      { latin: 'Matthias Ginter' },
      { latin: 'Benedikt Höwedes', ar: 'بينيديكت هوفيديس' },
      { latin: 'Mats Hummels', ar: 'ماتس هوملز' },
      { latin: 'Sami Khedira', ar: 'سامي خضيرة' },
      { latin: 'Bastian Schweinsteiger', ar: 'باستيان شفاينشتايغر' },
      { latin: 'Mesut Özil', ar: 'مسعود أوزيل' },
      { latin: 'André Schürrle', ar: 'أندريه شورله' },
      { latin: 'Lukas Podolski', ar: 'لوكاس بودولسكي' },
      { latin: 'Miroslav Klose', ar: 'ميروسلاف كلوزه' },
      { latin: 'Ron-Robert Zieler' },
      { latin: 'Thomas Müller', ar: 'توماس مولر' },
      { latin: 'Julian Draxler', ar: 'يوليان دراكسلر' },
      { latin: 'Erik Durm' },
      { latin: 'Philipp Lahm', ar: 'فيليب لام' },
      { latin: 'Per Mertesacker', ar: 'بير مرتيساكر' },
      { latin: 'Toni Kroos', ar: 'توني كروس' },
      { latin: 'Mario Götze', ar: 'ماريو غوتزه' },
      { latin: 'Jérôme Boateng', ar: 'جيروم بواتينغ' },
      { latin: 'Shkodran Mustafi' },
      { latin: 'Roman Weidenfeller' },
      { latin: 'Christoph Kramer' },
    ],
  },
  {
    year: 2018,
    host: 'روسيا',
    singleHost: true,
    champion: 'فرنسا',
    players: [
      { latin: 'Hugo Lloris', ar: 'هوغو لوريس' },
      { latin: 'Benjamin Pavard', ar: 'بنجامين بافار' },
      { latin: 'Presnel Kimpembe', ar: 'بريسنيل كيمبيمبي' },
      { latin: 'Raphaël Varane', ar: 'رافاييل فاران' },
      { latin: 'Samuel Umtiti', ar: 'صامويل أومتيتي' },
      { latin: 'Paul Pogba', ar: 'بول بوغبا' },
      { latin: 'Antoine Griezmann', ar: 'أنطوان غريزمان' },
      { latin: 'Thomas Lemar', ar: 'توما لومار' },
      { latin: 'Olivier Giroud', ar: 'أوليفييه جيرو' },
      { latin: 'Kylian Mbappé', ar: 'كيليان مبابي' },
      { latin: 'Ousmane Dembélé', ar: 'عثمان ديمبيليه' },
      { latin: 'Corentin Tolisso', ar: 'كورنتان توليسو' },
      { latin: "N'Golo Kanté", ar: 'نغولو كانتي' },
      { latin: 'Blaise Matuidi', ar: 'بليز ماتويدي' },
      { latin: 'Steven Nzonzi' },
      { latin: 'Steve Mandanda', ar: 'ستيف مانداندا' },
      { latin: 'Adil Rami', ar: 'عادل رامي' },
      { latin: 'Nabil Fekir', ar: 'نبيل فقير' },
      { latin: 'Djibril Sidibé' },
      { latin: 'Florian Thauvin', ar: 'فلوريان توفان' },
      { latin: 'Lucas Hernandez', ar: 'لوكاس هرنانديز' },
      { latin: 'Benjamin Mendy', ar: 'بنجامين ميندي' },
      { latin: 'Alphonse Areola', ar: 'ألفونس أريولا' },
    ],
  },
  {
    year: 2022,
    host: 'قطر',
    singleHost: true,
    champion: 'الأرجنتين',
    players: [
      { latin: 'Franco Armani', ar: 'فرانكو أرماني' },
      { latin: 'Juan Foyth', ar: 'خوان فويث' },
      { latin: 'Nicolás Tagliafico', ar: 'نيكولاس تاليافيكو' },
      { latin: 'Gonzalo Montiel', ar: 'غونزالو مونتييل' },
      { latin: 'Leandro Paredes', ar: 'لياندرو باريديس' },
      { latin: 'Germán Pezzella', ar: 'جيرمان بيزيلا' },
      { latin: 'Rodrigo De Paul', ar: 'رودريغو دي بول' },
      { latin: 'Marcos Acuña', ar: 'ماركوس أكونيا' },
      { latin: 'Julián Alvarez', ar: 'خوليان ألفاريز' },
      { latin: 'Lionel Messi', ar: 'ليونيل ميسي' },
      { latin: 'Ángel Di María', ar: 'أنخل دي ماريا' },
      { latin: 'Gerónimo Rulli' },
      { latin: 'Cristian Romero', ar: 'كريستيان روميرو' },
      { latin: 'Exequiel Palacios', ar: 'إكيزيل بالاسيوس' },
      { latin: 'Ángel Correa', ar: 'أنخل كوريا' },
      { latin: 'Thiago Almada' },
      { latin: 'Papu Gómez', ar: 'بابو غوميز' },
      { latin: 'Guido Rodríguez' },
      { latin: 'Nicolás Otamendi', ar: 'نيكولاس أوتامندي' },
      { latin: 'Alexis Mac Allister', ar: 'أليكسيس ماك أليستر' },
      { latin: 'Paulo Dybala', ar: 'باولو ديبالا' },
      { latin: 'Lautaro Martínez', ar: 'لاوتارو مارتينيز' },
      { latin: 'Emiliano Martínez', ar: 'إيميليانو مارتينيز' },
      { latin: 'Enzo Fernández', ar: 'إنزو فرنانديز' },
      { latin: 'Lisandro Martínez', ar: 'ليساندرو مارتينيز' },
      { latin: 'Nahuel Molina', ar: 'ناويل مولينا' },
    ],
  },
];

/** The players an edition may draw: those whose Arabic name is recorded. */
export const drawablePlayers = (squad: WorldCupSquad): readonly string[] =>
  squad.players
    .map((player) => player.ar)
    .filter((name): name is string => Boolean(name));
