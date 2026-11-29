/**
 * What a league's seasons recorded: who won it, who came second, who scored
 * most and for whom.
 *
 * This is the shape every league Scope shares, so one composer serves all of
 * them and a new league is a data file rather than a new module.
 *
 * Why the engine holds the facts instead of a file of finished questions:
 * football takes no invented content (owner), but that forbids a model
 * inventing a fact — not the engine assembling a question from one it was
 * given. A question built here cannot be wrong about the world, because
 * every part of it, the right answer and the wrong options alike, is read
 * from these rows. And the unit of work becomes the row: add a season and
 * every family gains a question, with nothing to review question by
 * question.
 */

export interface SeasonTopScorer {
  name: string;
  club: string;
  goals: number;
}

export interface LeagueSeason {
  /** As the question shows it: '2015-16'. */
  season: string;
  champion: string;
  /** Absent where the source gives champions only. */
  runnerUp?: string;
  /** Absent where the award was shared: two names is not one answer. */
  topScorer?: SeasonTopScorer;
}

export interface LeagueRecord {
  /** The Scope these seasons belong to. */
  scopeKey: string;
  /** As a question names it: «الدوري الإنجليزي». */
  name: string;
  source: string;
  seasons: readonly LeagueSeason[];
}

const s = (
  season: string,
  champion: string,
  runnerUp?: string,
  scorer?: [string, string, number],
): LeagueSeason => ({
  season,
  champion,
  ...(runnerUp ? { runnerUp } : {}),
  ...(scorer
    ? { topScorer: { name: scorer[0], club: scorer[1], goals: scorer[2] } }
    : {}),
});

/**
 * Read on 2026-11-29. Champions and runners-up come from two pages that agree
 * line for line; the Golden Boot from two more.
 *
 * Relegation is absent on purpose: the seasons table warned its own
 * relegation column was misaligned, and a check proved it — it lists QPR,
 * Norwich and Swansea as relegated in 2010-11, when those three were promoted
 * into 2011-12. Seasons whose Golden Boot was shared carry no scorer.
 */
export const PREMIER_LEAGUE: LeagueRecord = {
  scopeKey: 'premier-league',
  name: 'الدوري الإنجليزي',
  source: 'https://en.wikipedia.org/wiki/List_of_English_football_champions',
  seasons: [
    s('1992-93', 'مانشستر يونايتد', 'أستون فيلا', ['تيدي شيرينغهام', 'توتنهام', 22]),
    s('1993-94', 'مانشستر يونايتد', 'بلاكبيرن', ['آندي كول', 'نيوكاسل', 34]),
    s('1994-95', 'بلاكبيرن', 'مانشستر يونايتد', ['آلان شيرر', 'بلاكبيرن', 34]),
    s('1995-96', 'مانشستر يونايتد', 'نيوكاسل', ['آلان شيرر', 'بلاكبيرن', 31]),
    s('1996-97', 'مانشستر يونايتد', 'نيوكاسل', ['آلان شيرر', 'نيوكاسل', 25]),
    s('1997-98', 'أرسنال', 'مانشستر يونايتد'),
    s('1998-99', 'مانشستر يونايتد', 'أرسنال'),
    s('1999-00', 'مانشستر يونايتد', 'أرسنال', ['كيفن فيليبس', 'سندرلاند', 30]),
    s('2000-01', 'مانشستر يونايتد', 'أرسنال', ['هاسلبينك', 'تشيلسي', 23]),
    s('2001-02', 'أرسنال', 'ليفربول', ['تييري هنري', 'أرسنال', 24]),
    s('2002-03', 'مانشستر يونايتد', 'أرسنال', ['فان نيستلروي', 'مانشستر يونايتد', 25]),
    s('2003-04', 'أرسنال', 'تشيلسي', ['تييري هنري', 'أرسنال', 30]),
    s('2004-05', 'تشيلسي', 'أرسنال', ['تييري هنري', 'أرسنال', 25]),
    s('2005-06', 'تشيلسي', 'مانشستر يونايتد', ['تييري هنري', 'أرسنال', 27]),
    s('2006-07', 'مانشستر يونايتد', 'تشيلسي', ['ديدييه دروغبا', 'تشيلسي', 20]),
    s('2007-08', 'مانشستر يونايتد', 'تشيلسي', ['كريستيانو رونالدو', 'مانشستر يونايتد', 31]),
    s('2008-09', 'مانشستر يونايتد', 'ليفربول', ['نيكولا أنيلكا', 'تشيلسي', 19]),
    s('2009-10', 'تشيلسي', 'مانشستر يونايتد', ['ديدييه دروغبا', 'تشيلسي', 29]),
    s('2010-11', 'مانشستر يونايتد', 'تشيلسي'),
    s('2011-12', 'مانشستر سيتي', 'مانشستر يونايتد', ['فان بيرسي', 'أرسنال', 30]),
    s('2012-13', 'مانشستر يونايتد', 'مانشستر سيتي', ['فان بيرسي', 'مانشستر يونايتد', 26]),
    s('2013-14', 'مانشستر سيتي', 'ليفربول', ['لويس سواريز', 'ليفربول', 31]),
    s('2014-15', 'تشيلسي', 'مانشستر سيتي', ['سيرجيو أغويرو', 'مانشستر سيتي', 26]),
    s('2015-16', 'ليستر سيتي', 'أرسنال', ['هاري كين', 'توتنهام', 25]),
    s('2016-17', 'تشيلسي', 'توتنهام', ['هاري كين', 'توتنهام', 29]),
    s('2017-18', 'مانشستر سيتي', 'مانشستر يونايتد', ['محمد صلاح', 'ليفربول', 32]),
    s('2018-19', 'مانشستر سيتي', 'ليفربول'),
    s('2019-20', 'ليفربول', 'مانشستر سيتي', ['جيمي فاردي', 'ليستر سيتي', 23]),
    s('2020-21', 'مانشستر سيتي', 'مانشستر يونايتد', ['هاري كين', 'توتنهام', 23]),
    s('2021-22', 'مانشستر سيتي', 'ليفربول'),
    s('2022-23', 'مانشستر سيتي', 'أرسنال', ['إيرلينغ هالاند', 'مانشستر سيتي', 36]),
    s('2023-24', 'مانشستر سيتي', 'أرسنال', ['إيرلينغ هالاند', 'مانشستر سيتي', 27]),
    s('2024-25', 'ليفربول', 'أرسنال', ['محمد صلاح', 'ليفربول', 29]),
    s('2025-26', 'أرسنال', 'مانشستر سيتي', ['إيرلينغ هالاند', 'مانشستر سيتي', 27]),
  ],
};

export const LEAGUE_RECORDS: readonly LeagueRecord[] = [PREMIER_LEAGUE];

export const leagueForScope = (
  scopeKey: string | undefined,
): LeagueRecord | undefined =>
  LEAGUE_RECORDS.find((league) => league.scopeKey === scopeKey);
