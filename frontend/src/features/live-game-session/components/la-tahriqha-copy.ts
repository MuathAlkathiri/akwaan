import { laTahriqhaPointsLabel } from "../match/la-tahriqha.presentation";
import { useOnePlayer } from "./button-lines";

/** What «لا تحرقها» says on a phone, to a team or to one player. */
const TEAM = {
  mine: "مكوناتكم",
  write: (min: number, max: number) => `اكتبوا من ${min} إلى ${max} مكونات`,
  pays: (points: number) =>
    `لو كلها صح تاخذون ${laTahriqhaPointsLabel(points)}`,
  atLeast: (_typed: boolean) => "اكتبوا 3 مكونات على الأقل",
  lock: "ثبّتوا الطبق",
  locked: "ثبّتوا طبقكم",
  dish: "طبقكم",
  waitFor: (name: string, typed: boolean) =>
    `باقي ${name} ${typed ? "يكتبون" : "يختارون"}`,
  burnt: "انحرق طبقكم!",
  few: (count: number, _typed: boolean) => `كتبتوا ${count} بس`,
  none: (_typed: boolean) => "ما كتبتوا شي",
  full: "جبتوا الطبق كامل!",
  allRight: (count: number, _typed: boolean) =>
    `${count} من 5، وكل اللي كتبتوه صح`,
  results: "شوفوا النتيجة",
};

const ONE: typeof TEAM = {
  mine: "مكوناتك",
  write: (min, max) => `اكتب من ${min} إلى ${max} مكونات`,
  pays: (points) => `لو كلها صح تاخذ ${laTahriqhaPointsLabel(points)}`,
  atLeast: (typed) => `${typed ? "اكتب" : "اختر"} 3 مكونات على الأقل`,
  lock: "ثبّت الطبق",
  locked: "طبقك ثابت",
  dish: "طبقك",
  waitFor: () => "ننتظر الخصم",
  burnt: "انحرق طبقك!",
  few: (count, typed) => `${typed ? "كتبت" : "اخترت"} ${count} بس`,
  none: (typed) => (typed ? "ما كتبت شي" : "ما اخترت شي"),
  full: "جبت الطبق كامل!",
  allRight: (count, typed) =>
    `${count} من 5، وكل اللي ${typed ? "كتبته" : "اخترته"} صح`,
  results: "شوف النتيجة",
};

export const useLaTahriqhaCopy = () => (useOnePlayer() ? ONE : TEAM);
