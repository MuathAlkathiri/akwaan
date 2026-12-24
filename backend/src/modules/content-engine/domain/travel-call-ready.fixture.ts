import type { TravelCallPlaceRecord } from './travel-call-places';

/**
 * Test records in the version 2 shape of `places.json`: a country and a
 * landmark that come written. The words, pages and quotes are made up; nobody
 * checked them, and none of them is a question.
 */
const clue = (nth: string, page: string) => ({
  text: `${nth} رسالة من هنا`,
  source: `https://example.test/${page}`,
  quote: `the words of page ${page}`,
});

export const READY_COUNTRY: TravelCallPlaceRecord = {
  key: 'ready-country',
  answer: 'country',
  nameAr: 'تايلاند',
  nameEn: 'Thailand',
  countryAr: 'تايلاند',
  countryIso3: 'THA',
  article: 'https://en.wikipedia.org/wiki/Thailand',
  forbidden: [
    { label: 'تايلاند', forms: ['Thailand', 'Siam'] },
    { label: 'عاصمة الاختبار', forms: ['Test Capital'] },
    { label: 'معلم الاختبار', forms: ['Test Sight'] },
  ],
  clues: [clue('أول', 'one'), clue('ثاني', 'two'), clue('ثالث', 'three')],
  photo: {
    nameAr: 'معلم الاختبار',
    nameEn: 'Test Sight',
    article: 'https://en.wikipedia.org/wiki/Test_Sight',
    mustShow: 'the whole sight from the front',
    mustNotShow: 'a board with its name',
  },
};

export const READY_LANDMARK: TravelCallPlaceRecord = {
  key: 'ready-landmark',
  answer: 'landmark',
  nameAr: 'مرصد الاختبار',
  nameEn: 'Test Observatory',
  telling: ['مرصد', 'Observatory'],
  countryAr: 'اليابان',
  countryIso3: 'JPN',
  lat: 35.5,
  lng: 138.5,
  positionSource: 'https://www.wikidata.org/wiki/Q1',
  article: 'https://en.wikipedia.org/wiki/Test_Observatory',
  forbidden: [
    { label: 'مرصد الاختبار', forms: ['مرصد', 'Observatory'] },
    { label: 'اليابان', forms: ['Japan'] },
    { label: 'معبد', forms: ['temple'] },
  ],
  clues: [clue('أول', 'four'), clue('ثاني', 'five'), clue('ثالث', 'six')],
  photo: {
    nameAr: 'مرصد الاختبار',
    nameEn: 'Test Observatory',
    article: 'https://en.wikipedia.org/wiki/Test_Observatory',
    mustShow: 'its dome',
    mustNotShow: 'a board with its name',
  },
};
