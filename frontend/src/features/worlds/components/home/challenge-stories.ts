/**
 * How each challenge is played, in three short scenes each.
 *
 * Drawings from the approved mock, on a 600×300 stage. They are ours and
 * static: nothing here ever comes from a server or a player. The first team is
 * blue and stands on the right, the second pink; red is only ever «wrong».
 * `kind` picks the drawing's own motion in `home-scene.module.css`.
 */
import { HERO_SCENES } from "./hero-scenes";
import type { SceneDrawing } from "./home-scene";

export interface StoryBeat extends SceneDrawing {
  /** The one line under the scene. */
  caption: string;
  /** How long it stays, in ms. */
  stays: number;
}

export const CHALLENGE_STORIES: Readonly<
  Record<string, readonly StoryBeat[]>
> = {
  "read-your-opponent": [
    {
      caption: "يطلع السؤال",
      stays: 2800,
      kind: "s",
      drawing:
        "<text data-ar=\"\" x=\"300\" y=\"74\" font-size=\"40\" fill=\"#fff\">كم لاعب في فريق الكرة؟</text><g transform=\"translate(470 170)\"><g class=\"pp\" style=\"animation-delay:0.3s\"><rect x=\"-65.0\" y=\"-32.0\" width=\"130\" height=\"64\" rx=\"32.0\" fill=\"#fff\" stroke-width=\"5\"/><text x=\"0\" y=\"12.24\" font-size=\"34\" fill=\"#1B173B\">9</text></g></g><g transform=\"translate(300 170)\"><g class=\"pp\" style=\"animation-delay:0.6s\"><rect x=\"-65.0\" y=\"-32.0\" width=\"130\" height=\"64\" rx=\"32.0\" fill=\"#fff\" stroke-width=\"5\"/><text x=\"0\" y=\"12.24\" font-size=\"34\" fill=\"#1B173B\">11</text></g></g><g transform=\"translate(130 170)\"><g class=\"pp\" style=\"animation-delay:0.9s\"><rect x=\"-65.0\" y=\"-32.0\" width=\"130\" height=\"64\" rx=\"32.0\" fill=\"#fff\" stroke-width=\"5\"/><text x=\"0\" y=\"12.24\" font-size=\"34\" fill=\"#1B173B\">13</text></g></g>",
    },
    {
      caption: "الأول يجاوب بالسر، والثاني يتوقع",
      stays: 3800,
      kind: "s",
      drawing:
        "<rect x=\"360\" y=\"24\" width=\"160\" height=\"300\" rx=\"24\" fill=\"#1B173B\"/><rect x=\"371\" y=\"36\" width=\"138\" height=\"280\" rx=\"12\" fill=\"#F7F4ED\" stroke=\"none\"/><path d=\"M371 72v-24a12 12 0 0 1 12 -12h114a12 12 0 0 1 12 12v24z\" fill=\"hsl(var(--team-1-base))\" stroke=\"none\"/><text data-ar=\"\" x=\"440\" y=\"62\" font-size=\"20\" fill=\"#fff\">الفريق الأول</text><g transform=\"translate(440 112)\"><g class=\"pp\" style=\"animation-delay:0.3s\"><rect x=\"-58.0\" y=\"-24.0\" width=\"116\" height=\"48\" rx=\"24.0\" fill=\"#EFCF8E\" stroke-width=\"5\"/><text x=\"0\" y=\"10.08\" font-size=\"28\" fill=\"#1B173B\">11</text></g></g><path d=\"M384 150h112\" stroke-width=\"3\" opacity=\".25\"/><g transform=\"translate(440 196)\"><g class=\"pp\" style=\"animation-delay:0.8s\"><rect x=\"-58.0\" y=\"-22.0\" width=\"116\" height=\"44\" rx=\"22.0\" fill=\"hsl(var(--team-1-base))\" stroke-width=\"4\"/><text data-ar=\"\" x=\"0\" y=\"7.92\" font-size=\"22\" fill=\"#fff\">أعرفها</text></g></g><g transform=\"translate(440 252)\"><g class=\"pp\" style=\"animation-delay:0.8s\"><rect x=\"-58.0\" y=\"-22.0\" width=\"116\" height=\"44\" rx=\"22.0\" fill=\"#fff\" stroke-width=\"4\"/><text data-ar=\"\" x=\"0\" y=\"7.92\" font-size=\"22\" fill=\"#1B173B\">بهبد</text></g></g><rect x=\"80\" y=\"24\" width=\"160\" height=\"300\" rx=\"24\" fill=\"#1B173B\"/><rect x=\"91\" y=\"36\" width=\"138\" height=\"280\" rx=\"12\" fill=\"#F7F4ED\" stroke=\"none\"/><path d=\"M91 72v-24a12 12 0 0 1 12 -12h114a12 12 0 0 1 12 12v24z\" fill=\"hsl(var(--team-2-base))\" stroke=\"none\"/><text data-ar=\"\" x=\"160\" y=\"62\" font-size=\"20\" fill=\"#fff\">الفريق الثاني</text><text data-ar=\"\" x=\"160\" y=\"122\" font-size=\"22\" fill=\"#1B173B\">بيجاوبون صح؟</text><g transform=\"translate(196 200)\"><g class=\"pp\" style=\"animation-delay:1.5s\"><circle r=\"34\" fill=\"#fff\"/><g transform=\"scale(.8)\"><path d=\"M-20 2l14 16 26 -34\" fill=\"none\" stroke=\"#B9B9C6\" stroke-width=\"11\"/></g></g></g><g transform=\"translate(124 200)\"><g class=\"pp\" style=\"animation-delay:2.0s\"><circle r=\"34\" fill=\"hsl(var(--team-2-base))\"/><path d=\"M-13 -13L13 13M13 -13L-13 13\" fill=\"none\" stroke=\"#fff\" stroke-width=\"10\"/></g></g>",
    },
    {
      caption: "ينكشف كل شي",
      stays: 4600,
      kind: "s",
      drawing:
        "<text data-ar=\"\" x=\"300\" y=\"52\" font-size=\"36\" fill=\"#fff\">كم لاعب في فريق الكرة؟</text><g transform=\"translate(60 62) scale(.8)\"><g transform=\"translate(482 118)\"><g class=\"pp\" style=\"animation-delay:0.3s\"><rect x=\"-78\" y=\"-88\" width=\"156\" height=\"176\" rx=\"18\" fill=\"#fff\" stroke=\"hsl(var(--team-1-base))\" stroke-width=\"8\"/><text x=\"0\" y=\"26\" font-size=\"96\" fill=\"#CFC5F0\">؟</text></g></g><g transform=\"translate(482 118)\"><g class=\"stp\" style=\"animation-delay:1.0s\"><g transform=\"rotate(-10)\"><rect x=\"-74\" y=\"-36\" width=\"148\" height=\"72\" rx=\"14\" fill=\"#fff\" stroke=\"hsl(var(--team-1-base))\" stroke-width=\"7\"/><text data-ar=\"\" x=\"0\" y=\"16\" font-size=\"40\" fill=\"hsl(var(--team-1-base))\">أعرفها</text></g></g></g><text data-ar=\"\" x=\"482\" y=\"252\" font-size=\"24\" fill=\"#fff\">سر الأول</text><g transform=\"translate(300 118)\"><g class=\"pp\" style=\"animation-delay:1.7s\"><rect x=\"-78\" y=\"-88\" width=\"156\" height=\"176\" rx=\"18\" fill=\"#fff\" stroke=\"#1B173B\" stroke-width=\"8\"/><circle r=\"50\" fill=\"#1C8A57\"/><path d=\"M-20 2l14 16 26 -34\" fill=\"none\" stroke=\"#fff\" stroke-width=\"13\"/></g></g><text data-ar=\"\" x=\"300\" y=\"252\" font-size=\"24\" fill=\"#fff\">الجواب صح</text><g transform=\"translate(118 118)\"><g class=\"pp\" style=\"animation-delay:2.5s\"><rect x=\"-78\" y=\"-88\" width=\"156\" height=\"176\" rx=\"18\" fill=\"#fff\" stroke=\"hsl(var(--team-2-base))\" stroke-width=\"8\"/><text data-ar=\"\" x=\"0\" y=\"-8\" font-size=\"34\" fill=\"hsl(var(--team-2-base))\">قالوا</text><text data-ar=\"\" x=\"0\" y=\"36\" font-size=\"34\" fill=\"hsl(var(--team-2-base))\">يهبدون!</text></g></g><text data-ar=\"\" x=\"118\" y=\"252\" font-size=\"24\" fill=\"#fff\">توقّع الثاني</text></g>",
    },
  ],
  "bomb": [
    {
      caption: "صورة وحدة، وش اسمها؟",
      stays: 2800,
      kind: "s",
      drawing:
        "<text data-ar=\"\" x=\"300\" y=\"74\" font-size=\"40\" fill=\"#fff\">مين هذا؟</text><rect x=\"236\" y=\"118\" width=\"128\" height=\"138\" rx=\"16\" fill=\"#fff\"/><rect x=\"242\" y=\"124\" width=\"116\" height=\"126\" rx=\"10\" fill=\"#CFEAFB\" stroke=\"none\"/><path d=\"M250 250q4 -44 50 -44t50 44z\" fill=\"#7DBDEB\" stroke-width=\"4\"/><path d=\"M281 209v41M300 206v44M319 209v41\" stroke=\"#fff\" stroke-width=\"9\" fill=\"none\"/><rect x=\"291\" y=\"186\" width=\"18\" height=\"24\" rx=\"6\" fill=\"#E9BC93\" stroke-width=\"4\"/><circle cx=\"300\" cy=\"166\" r=\"25\" fill=\"#E9BC93\" stroke-width=\"4\"/><path d=\"M277 172q23 36 46 0q-3 24 -23 24t-23 -24z\" fill=\"#7A4B32\" stroke-width=\"3\"/><path d=\"M274 164q0 -32 26 -32t26 32q-10 -16 -26 -16t-26 16z\" fill=\"#4A2F22\" stroke-width=\"3\"/><circle cx=\"291\" cy=\"166\" r=\"3.5\" fill=\"#1B173B\" stroke=\"none\"/><circle cx=\"309\" cy=\"166\" r=\"3.5\" fill=\"#1B173B\" stroke=\"none\"/><path d=\"M293 180q7 5 14 0\" fill=\"none\" stroke-width=\"3\"/><circle cx=\"346\" cy=\"236\" r=\"17\" fill=\"#EFCF8E\" stroke-width=\"4\"/><text x=\"346\" y=\"243\" font-size=\"19\" fill=\"#1B173B\">10</text><rect x=\"30\" y=\"206\" width=\"84\" height=\"130\" rx=\"16\" fill=\"#1B173B\"/><rect x=\"39\" y=\"216\" width=\"66\" height=\"110\" rx=\"8\" fill=\"#EFCF8E\" stroke=\"none\"/><text x=\"72\" y=\"266\" font-size=\"34\" fill=\"#1B173B\">45</text><rect x=\"486\" y=\"206\" width=\"84\" height=\"130\" rx=\"16\" fill=\"#1B173B\"/><rect x=\"495\" y=\"216\" width=\"66\" height=\"110\" rx=\"8\" fill=\"#F7F4ED\" stroke=\"none\"/><text x=\"528\" y=\"266\" font-size=\"34\" fill=\"#1B173B\">45</text><rect x=\"39\" y=\"216\" width=\"66\" height=\"16\" rx=\"6\" fill=\"hsl(var(--team-1-base))\" stroke=\"none\"/><rect x=\"495\" y=\"216\" width=\"66\" height=\"16\" rx=\"6\" fill=\"hsl(var(--team-2-base))\" stroke=\"none\"/><g transform=\"translate(150 196)\"><g class=\"pp\" style=\"animation-delay:0.5s\"><g transform=\"scale(.62)\"><path d=\"M22 -36q8 -24 32 -22\" fill=\"none\" stroke-width=\"8\"/><path d=\"M56 -80l6 14 14 6 -14 6 -6 14 -6 -14 -14 -6 14 -6z\" fill=\"#EFCF8E\" stroke-width=\"4\"/><rect x=\"8\" y=\"-54\" width=\"26\" height=\"20\" rx=\"5\" fill=\"#1B173B\" transform=\"rotate(28 21 -44)\"/><circle r=\"40\" fill=\"#1B173B\"/><path d=\"M-24 -10a28 28 0 0 1 18 -20\" fill=\"none\" stroke=\"#fff\" stroke-width=\"7\" opacity=\".55\"/></g></g></g>",
    },
    {
      caption: "قولوها بالمايك",
      stays: 3400,
      kind: "s",
      drawing:
        "<rect x=\"220\" y=\"24\" width=\"160\" height=\"300\" rx=\"24\" fill=\"#1B173B\"/><rect x=\"231\" y=\"36\" width=\"138\" height=\"280\" rx=\"12\" fill=\"#F7F4ED\" stroke=\"none\"/><path d=\"M231 72v-24a12 12 0 0 1 12 -12h114a12 12 0 0 1 12 12v24z\" fill=\"hsl(var(--team-1-base))\" stroke=\"none\"/><text data-ar=\"\" x=\"300\" y=\"62\" font-size=\"20\" fill=\"#fff\">الفريق الأول</text><rect x=\"282\" y=\"112\" width=\"36\" height=\"74\" rx=\"18\" fill=\"hsl(var(--team-1-base))\"/><path d=\"M266 156a34 34 0 0 0 68 0M300 192v26M278 220h44\" fill=\"none\" stroke-width=\"6\"/><g transform=\"translate(300 150)\"><g class=\"pp\" style=\"animation-delay:0.3s\"><path d=\"M98 -20q16 20 0 40\" fill=\"none\" stroke=\"#fff\" stroke-width=\"7\"/></g></g><g transform=\"translate(300 150)\"><g class=\"pp\" style=\"animation-delay:0.3s\"><path d=\"M-98 -20q-16 20 0 40\" fill=\"none\" stroke=\"#fff\" stroke-width=\"7\"/></g></g><g transform=\"translate(300 150)\"><g class=\"pp\" style=\"animation-delay:0.55s\"><path d=\"M122 -32q21 32 0 64\" fill=\"none\" stroke=\"#fff\" stroke-width=\"7\"/></g></g><g transform=\"translate(300 150)\"><g class=\"pp\" style=\"animation-delay:0.55s\"><path d=\"M-122 -32q-21 32 0 64\" fill=\"none\" stroke=\"#fff\" stroke-width=\"7\"/></g></g><g transform=\"translate(500 84)\"><g class=\"pp\" style=\"animation-delay:1.2s\"><path d=\"M-76 -40h152a16 16 0 0 1 16 16v48a16 16 0 0 1 -16 16h-104l-30 26 4 -26h-22a16 16 0 0 1 -16 -16v-48a16 16 0 0 1 16 -16z\" fill=\"#fff\"/><text data-ar=\"\" x=\"0\" y=\"12\" font-size=\"34\" fill=\"#1B173B\">ميسي!</text></g></g><g transform=\"translate(96 150)\"><g class=\"pp\" style=\"animation-delay:2.0s\"><circle r=\"44\" fill=\"#1C8A57\"/><path d=\"M-20 2l14 16 26 -34\" fill=\"none\" stroke=\"#fff\" stroke-width=\"12\"/></g></g>",
    },
    {
      caption: "صح؟ القنبلة تروح لهم",
      stays: 5200,
      kind: "bomb",
      drawing:
        "<path d=\"M72 200Q300 10 528 200\" fill=\"none\" stroke=\"#fff\" stroke-width=\"6\" stroke-dasharray=\"1 18\" opacity=\".8\"/><rect x=\"30\" y=\"206\" width=\"84\" height=\"130\" rx=\"16\" fill=\"#1B173B\"/><rect x=\"39\" y=\"216\" width=\"66\" height=\"110\" rx=\"8\" fill=\"#F7F4ED\" stroke=\"none\"/><rect class=\"tk t0\" style=\"--a:0s;--b:1.4s\" x=\"39\" y=\"216\" width=\"66\" height=\"110\" rx=\"8\" fill=\"#EFCF8E\" stroke=\"none\"/><text class=\"tk t0\" style=\"--a:0s;--b:0.5s\" x=\"72\" y=\"266\" font-size=\"34\" fill=\"#1B173B\">31</text><text class=\"tk\" style=\"--a:0.5s;--b:1.0s\" x=\"72\" y=\"266\" font-size=\"34\" fill=\"#1B173B\">30</text><text class=\"tk\" style=\"--a:1.0s;--b:99s\" x=\"72\" y=\"266\" font-size=\"34\" fill=\"#1B173B\">29</text><rect x=\"486\" y=\"206\" width=\"84\" height=\"130\" rx=\"16\" fill=\"#1B173B\"/><rect x=\"495\" y=\"216\" width=\"66\" height=\"110\" rx=\"8\" fill=\"#F7F4ED\" stroke=\"none\"/><rect class=\"tk\" style=\"--a:2.1s;--b:99s\" x=\"495\" y=\"216\" width=\"66\" height=\"110\" rx=\"8\" fill=\"#EFCF8E\" stroke=\"none\"/><text class=\"tk t0\" style=\"--a:0s;--b:2.6s\" x=\"528\" y=\"266\" font-size=\"34\" fill=\"#1B173B\">12</text><text class=\"tk\" style=\"--a:2.6s;--b:3.1s\" x=\"528\" y=\"266\" font-size=\"34\" fill=\"#1B173B\">11</text><text class=\"tk\" style=\"--a:3.1s;--b:3.6s\" x=\"528\" y=\"266\" font-size=\"34\" fill=\"#1B173B\">10</text><text class=\"tk\" style=\"--a:3.6s;--b:4.1s\" x=\"528\" y=\"266\" font-size=\"34\" fill=\"#1B173B\">9</text><text class=\"tk\" style=\"--a:4.1s;--b:99s\" x=\"528\" y=\"266\" font-size=\"34\" fill=\"#1B173B\">8</text><rect x=\"236\" y=\"118\" width=\"128\" height=\"138\" rx=\"16\" fill=\"#fff\"/><rect x=\"242\" y=\"124\" width=\"116\" height=\"126\" rx=\"10\" fill=\"#CFEAFB\" stroke=\"none\"/><path d=\"M250 250q4 -44 50 -44t50 44z\" fill=\"#7DBDEB\" stroke-width=\"4\"/><path d=\"M281 209v41M300 206v44M319 209v41\" stroke=\"#fff\" stroke-width=\"9\" fill=\"none\"/><rect x=\"291\" y=\"186\" width=\"18\" height=\"24\" rx=\"6\" fill=\"#E9BC93\" stroke-width=\"4\"/><circle cx=\"300\" cy=\"166\" r=\"25\" fill=\"#E9BC93\" stroke-width=\"4\"/><path d=\"M277 172q23 36 46 0q-3 24 -23 24t-23 -24z\" fill=\"#7A4B32\" stroke-width=\"3\"/><path d=\"M274 164q0 -32 26 -32t26 32q-10 -16 -26 -16t-26 16z\" fill=\"#4A2F22\" stroke-width=\"3\"/><circle cx=\"291\" cy=\"166\" r=\"3.5\" fill=\"#1B173B\" stroke=\"none\"/><circle cx=\"309\" cy=\"166\" r=\"3.5\" fill=\"#1B173B\" stroke=\"none\"/><path d=\"M293 180q7 5 14 0\" fill=\"none\" stroke-width=\"3\"/><circle cx=\"346\" cy=\"236\" r=\"17\" fill=\"#EFCF8E\" stroke-width=\"4\"/><text x=\"346\" y=\"243\" font-size=\"19\" fill=\"#1B173B\">10</text><g class=\"bx\"><g class=\"by\"><g class=\"bs\"><path d=\"M22 -36q8 -24 32 -22\" fill=\"none\" stroke-width=\"8\"/><path class=\"sp\" d=\"M56 -80l6 14 14 6 -14 6 -6 14 -6 -14 -14 -6 14 -6z\" fill=\"#EFCF8E\" stroke-width=\"4\"/><rect x=\"8\" y=\"-54\" width=\"26\" height=\"20\" rx=\"5\" fill=\"#1B173B\" transform=\"rotate(28 21 -44)\"/><circle r=\"40\" fill=\"#1B173B\"/><path d=\"M-24 -10a28 28 0 0 1 18 -20\" fill=\"none\" stroke=\"#fff\" stroke-width=\"7\" opacity=\".55\"/></g></g></g><rect x=\"39\" y=\"216\" width=\"66\" height=\"16\" rx=\"6\" fill=\"hsl(var(--team-1-base))\" stroke=\"none\"/><rect x=\"495\" y=\"216\" width=\"66\" height=\"16\" rx=\"6\" fill=\"hsl(var(--team-2-base))\" stroke=\"none\"/>",
    },
  ],
  "closest": [
    {
      caption: "خمّنوا الرقم",
      stays: 3800,
      ...HERO_SCENES["closest"],
    },
    {
      caption: "أو احفظوا اللون ثم دلّوا عليه",
      stays: 4400,
      kind: "s",
      drawing:
        "<defs><linearGradient id=\"xhue\" x1=\"0\" x2=\"1\" y1=\"0\" y2=\"0\"><stop offset=\"0\" stop-color=\"hsl(0 85% 50%)\"/><stop offset=\"0.17\" stop-color=\"hsl(60 85% 50%)\"/><stop offset=\"0.33\" stop-color=\"hsl(120 85% 50%)\"/><stop offset=\"0.5\" stop-color=\"hsl(180 85% 50%)\"/><stop offset=\"0.67\" stop-color=\"hsl(240 85% 50%)\"/><stop offset=\"0.83\" stop-color=\"hsl(300 85% 50%)\"/><stop offset=\"1\" stop-color=\"hsl(0 85% 50%)\"/></linearGradient></defs><text data-ar=\"\" x=\"300\" y=\"54\" font-size=\"34\" fill=\"#fff\">احفظوا اللون!</text><rect x=\"222\" y=\"74\" width=\"156\" height=\"120\" rx=\"18\" fill=\"#fff\"/><g transform=\"translate(300 136)\"><path d=\"M-44 -34l26 -14q18 14 36 0l26 14 22 26 -22 18 -12 -12v50h-64v-50l-12 12 -22 -18z\" fill=\"hsl(170 85% 42%)\" stroke-width=\"5\"/></g><g transform=\"translate(300 136)\"><g class=\"off2\" style=\"animation-delay:1.3s\"><rect x=\"-72\" y=\"-56\" width=\"144\" height=\"108\" rx=\"12\" fill=\"#fff\" stroke=\"none\"/><path d=\"M-44 -34l26 -14q18 14 36 0l26 14 22 26 -22 18 -12 -12v50h-64v-50l-12 12 -22 -18z\" fill=\"#B9B9C6\" stroke-width=\"5\"/><text x=\"0\" y=\"22\" font-size=\"54\" fill=\"#fff\">؟</text></g></g><g transform=\"translate(300 246)\"><g class=\"pp\" style=\"animation-delay:1.6s\"><rect x=\"-250\" y=\"-13\" width=\"500\" height=\"26\" rx=\"13\" fill=\"url(#xhue)\"/></g></g><g transform=\"translate(120 246)\"><g class=\"pp\" style=\"animation-delay:2.1s\"><circle r=\"21\" fill=\"hsl(var(--team-1-base))\" stroke=\"#fff\" stroke-width=\"6\"/></g></g><g transform=\"translate(294 246)\"><g class=\"pp\" style=\"animation-delay:2.5s\"><circle r=\"30\" fill=\"none\" stroke=\"#EFCF8E\" stroke-width=\"7\"/><circle r=\"21\" fill=\"hsl(var(--team-2-base))\" stroke=\"#fff\" stroke-width=\"6\"/></g></g>",
    },
    {
      caption: "أو قلّدوا الصوت",
      stays: 3400,
      kind: "s",
      drawing:
        "<text data-ar=\"\" x=\"300\" y=\"66\" font-size=\"36\" fill=\"#fff\">قلّدوا الصوت</text><g transform=\"translate(300 176)\"><g class=\"pp\" style=\"animation-delay:0.3s\"><rect x=\"-66\" y=\"-15.0\" width=\"12\" height=\"30\" rx=\"6\" fill=\"#fff\" stroke-width=\"3\"/><rect x=\"-46\" y=\"-31.0\" width=\"12\" height=\"62\" rx=\"6\" fill=\"#fff\" stroke-width=\"3\"/><rect x=\"-26\" y=\"-22.0\" width=\"12\" height=\"44\" rx=\"6\" fill=\"#fff\" stroke-width=\"3\"/><rect x=\"-6\" y=\"-45.0\" width=\"12\" height=\"90\" rx=\"6\" fill=\"#fff\" stroke-width=\"3\"/><rect x=\"14\" y=\"-27.0\" width=\"12\" height=\"54\" rx=\"6\" fill=\"#fff\" stroke-width=\"3\"/><rect x=\"34\" y=\"-36.0\" width=\"12\" height=\"72\" rx=\"6\" fill=\"#fff\" stroke-width=\"3\"/><rect x=\"54\" y=\"-18.0\" width=\"12\" height=\"36\" rx=\"6\" fill=\"#fff\" stroke-width=\"3\"/></g></g><g transform=\"translate(486 180)\"><g class=\"pp\" style=\"animation-delay:0.9s\"><circle r=\"58\" fill=\"#fff\" stroke=\"hsl(var(--team-1-base))\" stroke-width=\"10\"/><rect x=\"-16\" y=\"-44\" width=\"32\" height=\"62\" rx=\"16\" fill=\"hsl(var(--team-1-base))\"/><path d=\"M-30 -8a30 30 0 0 0 60 0M0 24v22M-18 48h36\" fill=\"none\" stroke-width=\"6\"/></g></g><g transform=\"translate(114 180)\"><g class=\"pp\" style=\"animation-delay:1.3s\"><circle r=\"58\" fill=\"#fff\" stroke=\"hsl(var(--team-2-base))\" stroke-width=\"10\"/><rect x=\"-16\" y=\"-44\" width=\"32\" height=\"62\" rx=\"16\" fill=\"hsl(var(--team-2-base))\"/><path d=\"M-30 -8a30 30 0 0 0 60 0M0 24v22M-18 48h36\" fill=\"none\" stroke-width=\"6\"/></g></g><g transform=\"translate(486 100)\"><g class=\"pp\" style=\"animation-delay:2.0s\"><rect x=\"-46.0\" y=\"-19.0\" width=\"92\" height=\"38\" rx=\"19.0\" fill=\"#EFCF8E\" stroke-width=\"4\"/><text data-ar=\"\" x=\"0\" y=\"7.92\" font-size=\"22\" fill=\"#1B173B\">أقرب</text></g></g>",
    },
  ],
  "top-5": [
    {
      caption: "تطلع لكم بطاقة",
      stays: 3000,
      kind: "s",
      drawing:
        "<text data-ar=\"\" x=\"300\" y=\"62\" font-size=\"36\" fill=\"#fff\">أفضل 5 هدافين</text><g transform=\"translate(300 180)\"><g class=\"pp\" style=\"animation-delay:0.4s\"><rect x=\"-100\" y=\"-66\" width=\"200\" height=\"132\" rx=\"20\" fill=\"#fff\"/><text data-ar=\"\" x=\"0\" y=\"4\" font-size=\"38\" fill=\"#1B173B\">رونالدو</text><text data-ar=\"\" x=\"0\" y=\"42\" font-size=\"21\" fill=\"#6A4FC9\">صح ولا فخ؟</text></g></g>",
    },
    {
      caption: "تحتفظون فيها أو تدسّونها عليهم",
      stays: 3400,
      kind: "s",
      drawing:
        "<rect x=\"220\" y=\"24\" width=\"160\" height=\"300\" rx=\"24\" fill=\"#1B173B\"/><rect x=\"231\" y=\"36\" width=\"138\" height=\"280\" rx=\"12\" fill=\"#F7F4ED\" stroke=\"none\"/><path d=\"M231 72v-24a12 12 0 0 1 12 -12h114a12 12 0 0 1 12 12v24z\" fill=\"hsl(var(--team-1-base))\" stroke=\"none\"/><text data-ar=\"\" x=\"300\" y=\"62\" font-size=\"20\" fill=\"#fff\">الفريق الأول</text><g transform=\"translate(300 122)\"><g class=\"pp\" style=\"animation-delay:0.3s\"><rect x=\"-58\" y=\"-30\" width=\"116\" height=\"60\" rx=\"12\" fill=\"#fff\" stroke-width=\"4\"/><text data-ar=\"\" x=\"0\" y=\"9\" font-size=\"24\" fill=\"#1B173B\">رونالدو</text></g></g><g transform=\"translate(300 200)\"><g class=\"pp\" style=\"animation-delay:0.9s\"><rect x=\"-60.0\" y=\"-23.0\" width=\"120\" height=\"46\" rx=\"23.0\" fill=\"#1C8A57\" stroke-width=\"4\"/><text data-ar=\"\" x=\"0\" y=\"7.92\" font-size=\"22\" fill=\"#fff\">أحتفظ</text></g></g><g transform=\"translate(300 256)\"><g class=\"pp\" style=\"animation-delay:1.2s\"><rect x=\"-60.0\" y=\"-23.0\" width=\"120\" height=\"46\" rx=\"23.0\" fill=\"#fff\" stroke-width=\"4\"/><text data-ar=\"\" x=\"0\" y=\"7.92\" font-size=\"22\" fill=\"#1B173B\">أدسّها</text></g></g>",
    },
    {
      caption: "الصح عندكم، والفخ عليهم",
      stays: 4200,
      kind: "s",
      drawing:
        "<g transform=\"translate(450 58)\"><g class=\"pp\" style=\"animation-delay:0.2s\"><rect x=\"-75.0\" y=\"-21.0\" width=\"150\" height=\"42\" rx=\"21.0\" fill=\"hsl(var(--team-1-base))\" stroke-width=\"4\"/><text data-ar=\"\" x=\"0\" y=\"7.2\" font-size=\"20\" fill=\"#fff\">الفريق الأول</text></g></g><g transform=\"translate(150 58)\"><g class=\"pp\" style=\"animation-delay:0.2s\"><rect x=\"-75.0\" y=\"-21.0\" width=\"150\" height=\"42\" rx=\"21.0\" fill=\"hsl(var(--team-2-base))\" stroke-width=\"4\"/><text data-ar=\"\" x=\"0\" y=\"7.2\" font-size=\"20\" fill=\"#fff\">الفريق الثاني</text></g></g><g transform=\"translate(0 0)\"><g class=\"pp\" style=\"animation-delay:0.2s\"><rect x=\"338\" y=\"120\" width=\"40\" height=\"54\" rx=\"9\" fill=\"none\" stroke=\"#fff\" stroke-width=\"4\" stroke-dasharray=\"6 7\" opacity=\".7\"/></g></g><g transform=\"translate(0 0)\"><g class=\"pp\" style=\"animation-delay:0.2s\"><rect x=\"384\" y=\"120\" width=\"40\" height=\"54\" rx=\"9\" fill=\"none\" stroke=\"#fff\" stroke-width=\"4\" stroke-dasharray=\"6 7\" opacity=\".7\"/></g></g><g transform=\"translate(0 0)\"><g class=\"pp\" style=\"animation-delay:1.1s\"><rect x=\"430\" y=\"120\" width=\"40\" height=\"54\" rx=\"9\" fill=\"#fff\"/><g transform=\"translate(450 147)\"><g transform=\"scale(0.5)\"><path d=\"M-20 2l14 16 26 -34\" fill=\"none\" stroke=\"#1C8A57\" stroke-width=\"12\"/></g></g></g></g><g transform=\"translate(0 0)\"><g class=\"pp\" style=\"animation-delay:0.8s\"><rect x=\"476\" y=\"120\" width=\"40\" height=\"54\" rx=\"9\" fill=\"#fff\"/><g transform=\"translate(496 147)\"><g transform=\"scale(0.5)\"><path d=\"M-20 2l14 16 26 -34\" fill=\"none\" stroke=\"#1C8A57\" stroke-width=\"12\"/></g></g></g></g><g transform=\"translate(0 0)\"><g class=\"pp\" style=\"animation-delay:0.5s\"><rect x=\"522\" y=\"120\" width=\"40\" height=\"54\" rx=\"9\" fill=\"#fff\"/><g transform=\"translate(542 147)\"><g transform=\"scale(0.5)\"><path d=\"M-20 2l14 16 26 -34\" fill=\"none\" stroke=\"#1C8A57\" stroke-width=\"12\"/></g></g></g></g><g transform=\"translate(0 0)\"><g class=\"pp\" style=\"animation-delay:0.2s\"><rect x=\"38\" y=\"120\" width=\"40\" height=\"54\" rx=\"9\" fill=\"none\" stroke=\"#fff\" stroke-width=\"4\" stroke-dasharray=\"6 7\" opacity=\".7\"/></g></g><g transform=\"translate(0 0)\"><g class=\"pp\" style=\"animation-delay:0.2s\"><rect x=\"84\" y=\"120\" width=\"40\" height=\"54\" rx=\"9\" fill=\"none\" stroke=\"#fff\" stroke-width=\"4\" stroke-dasharray=\"6 7\" opacity=\".7\"/></g></g><g transform=\"translate(0 0)\"><g class=\"pp\" style=\"animation-delay:0.2s\"><rect x=\"130\" y=\"120\" width=\"40\" height=\"54\" rx=\"9\" fill=\"none\" stroke=\"#fff\" stroke-width=\"4\" stroke-dasharray=\"6 7\" opacity=\".7\"/></g></g><g transform=\"translate(0 0)\"><g class=\"pp\" style=\"animation-delay:0.2s\"><rect x=\"176\" y=\"120\" width=\"40\" height=\"54\" rx=\"9\" fill=\"none\" stroke=\"#fff\" stroke-width=\"4\" stroke-dasharray=\"6 7\" opacity=\".7\"/></g></g><g transform=\"translate(0 0)\"><g class=\"pp\" style=\"animation-delay:1.9s\"><rect x=\"222\" y=\"120\" width=\"40\" height=\"54\" rx=\"9\" fill=\"#fff\"/><g transform=\"translate(242 147)\"><path d=\"M-8 -8L8 8M8 -8L-8 8\" fill=\"none\" stroke=\"#1B173B\" stroke-width=\"7\"/></g></g></g><g transform=\"translate(450 224)\"><g class=\"pp\" style=\"animation-delay:1.6s\"><rect x=\"-60.0\" y=\"-20.0\" width=\"120\" height=\"40\" rx=\"20.0\" fill=\"#EFCF8E\" stroke-width=\"5\"/><text data-ar=\"\" x=\"0\" y=\"7.92\" font-size=\"22\" fill=\"#1B173B\">الصح</text></g></g><g transform=\"translate(150 224)\"><g class=\"pp\" style=\"animation-delay:2.3s\"><rect x=\"-60.0\" y=\"-20.0\" width=\"120\" height=\"40\" rx=\"20.0\" fill=\"#fff\" stroke-width=\"5\"/><text data-ar=\"\" x=\"0\" y=\"7.92\" font-size=\"22\" fill=\"#1B173B\">الفخ</text></g></g>",
    },
  ],
  "first-note": [
    {
      caption: "مزاد على الثواني",
      stays: 3600,
      kind: "s",
      drawing:
        "<text data-ar=\"\" x=\"300\" y=\"70\" font-size=\"34\" fill=\"#fff\">مين يعرفها بأقل ثواني؟</text><g transform=\"translate(480 176)\"><g class=\"pp\" style=\"animation-delay:0.3s\"><circle r=\"50\" fill=\"#fff\" stroke=\"hsl(var(--team-1-base))\" stroke-width=\"9\"/><text x=\"0\" y=\"15.84\" font-size=\"44\" fill=\"#1B173B\">12</text></g></g><g transform=\"translate(382 26)\"><g class=\"pp\" style=\"animation-delay:0.7s\"><path d=\"M32 150h-52m16 -14l-16 14 16 14\" fill=\"none\" stroke=\"#fff\" stroke-width=\"6\"/></g></g><g transform=\"translate(300 176)\"><g class=\"pp\" style=\"animation-delay:1.0s\"><circle r=\"50\" fill=\"#fff\" stroke=\"hsl(var(--team-2-base))\" stroke-width=\"9\"/><text x=\"0\" y=\"15.84\" font-size=\"44\" fill=\"#1B173B\">8</text></g></g><g transform=\"translate(202 26)\"><g class=\"pp\" style=\"animation-delay:1.4s\"><path d=\"M32 150h-52m16 -14l-16 14 16 14\" fill=\"none\" stroke=\"#fff\" stroke-width=\"6\"/></g></g><g transform=\"translate(120 176)\"><g class=\"pp\" style=\"animation-delay:1.7s\"><circle r=\"60\" fill=\"#EFCF8E\" stroke=\"hsl(var(--team-1-base))\" stroke-width=\"9\"/><text x=\"0\" y=\"19.44\" font-size=\"54\" fill=\"#1B173B\">5</text></g></g><g transform=\"translate(166 124)\"><g class=\"pp\" style=\"animation-delay:2.2s\"><circle r=\"22\" fill=\"#1C8A57\"/><g transform=\"scale(.5)\"><path d=\"M-20 2l14 16 26 -34\" fill=\"none\" stroke=\"#fff\" stroke-width=\"12\"/></g></g></g>",
    },
    {
      caption: "تسمعون اللي زايدتوا عليه",
      stays: 4600,
      ...HERO_SCENES["first-note"],
    },
    {
      caption: "أقل ثواني، نقاط أكثر",
      stays: 3400,
      kind: "s",
      drawing:
        "<g transform=\"translate(300 100)\"><g class=\"pp\" style=\"animation-delay:0.3s\"><g opacity=\"1\"><g transform=\"translate(150 0)\"><rect x=\"-95.0\" y=\"-31.0\" width=\"190\" height=\"62\" rx=\"31.0\" fill=\"#fff\" stroke-width=\"5\"/><text data-ar=\"\" x=\"0\" y=\"10.08\" font-size=\"28\" fill=\"#1B173B\">5 ثواني</text></g><path d=\"M40 0h-66m18 -16l-18 16 18 16\" fill=\"none\" stroke=\"#fff\" stroke-width=\"7\"/><g transform=\"translate(-130 0)\"><circle r=\"70\" fill=\"#EFCF8E\"/><text x=\"0\" y=\"14.0\" font-size=\"52.5\" fill=\"#1B173B\">11</text><text data-ar=\"\" x=\"0\" y=\"43.4\" font-size=\"21.0\" fill=\"#1B173B\">نقطة</text></g></g></g></g><g transform=\"translate(300 232)\"><g class=\"pp\" style=\"animation-delay:1.2s\"><g opacity=\"0.75\"><g transform=\"translate(150 0)\"><rect x=\"-95.0\" y=\"-31.0\" width=\"190\" height=\"62\" rx=\"31.0\" fill=\"#fff\" stroke-width=\"5\"/><text data-ar=\"\" x=\"0\" y=\"10.08\" font-size=\"28\" fill=\"#1B173B\">12 ثانية</text></g><path d=\"M40 0h-66m18 -16l-18 16 18 16\" fill=\"none\" stroke=\"#fff\" stroke-width=\"7\"/><g transform=\"translate(-130 0)\"><circle r=\"44\" fill=\"#EFCF8E\"/><text x=\"0\" y=\"8.8\" font-size=\"33.0\" fill=\"#1B173B\">4</text><text data-ar=\"\" x=\"0\" y=\"27.28\" font-size=\"13.2\" fill=\"#1B173B\">نقطة</text></g></g></g></g>",
    },
  ],
  "laqatha": [
    {
      caption: "أدلة الفيلم تطلع وحدة وحدة",
      stays: 4000,
      kind: "s",
      drawing:
        "<text data-ar=\"\" x=\"300\" y=\"56\" font-size=\"36\" fill=\"#fff\">أي فيلم؟</text><g transform=\"translate(470 180)\"><g class=\"pp\" style=\"animation-delay:0.3s\"><rect x=\"-72\" y=\"-58\" width=\"144\" height=\"116\" rx=\"18\" fill=\"#fff\"/><rect x=\"-46\" y=\"-26\" width=\"92\" height=\"12\" rx=\"6\" fill=\"#CFC5F0\" stroke=\"none\"/><rect x=\"-46\" y=\"-2\" width=\"74\" height=\"12\" rx=\"6\" fill=\"#CFC5F0\" stroke=\"none\"/><rect x=\"-46\" y=\"22\" width=\"56\" height=\"12\" rx=\"6\" fill=\"#CFC5F0\" stroke=\"none\"/><circle cx=\"60\" cy=\"-48\" r=\"24\" fill=\"#EFCF8E\"/><text x=\"60\" y=\"-37\" font-size=\"28\" fill=\"#1B173B\">5</text></g></g><g transform=\"translate(300 180)\"><g class=\"pp\" style=\"animation-delay:1.2s\"><rect x=\"-72\" y=\"-58\" width=\"144\" height=\"116\" rx=\"18\" fill=\"#fff\"/><rect x=\"-46\" y=\"-26\" width=\"92\" height=\"12\" rx=\"6\" fill=\"#CFC5F0\" stroke=\"none\"/><rect x=\"-46\" y=\"-2\" width=\"74\" height=\"12\" rx=\"6\" fill=\"#CFC5F0\" stroke=\"none\"/><rect x=\"-46\" y=\"22\" width=\"56\" height=\"12\" rx=\"6\" fill=\"#CFC5F0\" stroke=\"none\"/><circle cx=\"60\" cy=\"-48\" r=\"24\" fill=\"#EFCF8E\"/><text x=\"60\" y=\"-37\" font-size=\"28\" fill=\"#1B173B\">4</text></g></g><g transform=\"translate(130 180)\"><g class=\"pp\" style=\"animation-delay:2.1s\"><rect x=\"-72\" y=\"-58\" width=\"144\" height=\"116\" rx=\"18\" fill=\"#fff\"/><rect x=\"-46\" y=\"-26\" width=\"92\" height=\"12\" rx=\"6\" fill=\"#CFC5F0\" stroke=\"none\"/><rect x=\"-46\" y=\"-2\" width=\"74\" height=\"12\" rx=\"6\" fill=\"#CFC5F0\" stroke=\"none\"/><rect x=\"-46\" y=\"22\" width=\"56\" height=\"12\" rx=\"6\" fill=\"#CFC5F0\" stroke=\"none\"/><circle cx=\"60\" cy=\"-48\" r=\"24\" fill=\"#EFCF8E\"/><text x=\"60\" y=\"-37\" font-size=\"28\" fill=\"#1B173B\">3</text></g></g>",
    },
    {
      caption: "أول من يضغط يجاوب",
      stays: 3200,
      kind: "s",
      drawing:
        "<rect x=\"360\" y=\"24\" width=\"160\" height=\"300\" rx=\"24\" fill=\"#1B173B\"/><rect x=\"371\" y=\"36\" width=\"138\" height=\"280\" rx=\"12\" fill=\"#F7F4ED\" stroke=\"none\"/><path d=\"M371 72v-24a12 12 0 0 1 12 -12h114a12 12 0 0 1 12 12v24z\" fill=\"hsl(var(--team-1-base))\" stroke=\"none\"/><text data-ar=\"\" x=\"440\" y=\"62\" font-size=\"20\" fill=\"#fff\">الفريق الأول</text><g transform=\"translate(440 196)\"><g class=\"pp\" style=\"animation-delay:0.4s\"><circle r=\"52\" fill=\"hsl(var(--team-1-base))\"/><text data-ar=\"\" x=\"0\" y=\"10\" font-size=\"28\" fill=\"#fff\">جاوب</text></g></g><g transform=\"translate(440 196)\"><g class=\"pp\" style=\"animation-delay:1.0s\"><circle r=\"64\" fill=\"none\" stroke=\"#EFCF8E\" stroke-width=\"8\"/></g></g><rect x=\"80\" y=\"24\" width=\"160\" height=\"300\" rx=\"24\" fill=\"#1B173B\"/><rect x=\"91\" y=\"36\" width=\"138\" height=\"280\" rx=\"12\" fill=\"#F7F4ED\" stroke=\"none\"/><path d=\"M91 72v-24a12 12 0 0 1 12 -12h114a12 12 0 0 1 12 12v24z\" fill=\"hsl(var(--team-2-base))\" stroke=\"none\"/><text data-ar=\"\" x=\"160\" y=\"62\" font-size=\"20\" fill=\"#fff\">الفريق الثاني</text><circle cx=\"160\" cy=\"196\" r=\"52\" fill=\"#D5D5DE\"/><text data-ar=\"\" x=\"160\" y=\"206\" font-size=\"28\" fill=\"#8E8E9A\">جاوب</text>",
    },
    {
      caption: "صح؟ النقاط لكم",
      stays: 3400,
      kind: "s",
      drawing:
        "<g transform=\"translate(300 104)\"><g class=\"pp\" style=\"animation-delay:0.3s\"><rect x=\"-150.0\" y=\"-38.0\" width=\"300\" height=\"76\" rx=\"38.0\" fill=\"#fff\" stroke-width=\"5\"/><text data-ar=\"\" x=\"0\" y=\"12.96\" font-size=\"36\" fill=\"#1B173B\">الأسد الملك</text></g></g><g transform=\"translate(400 214)\"><g class=\"pp\" style=\"animation-delay:1.0s\"><circle r=\"42\" fill=\"#1C8A57\"/><path d=\"M-20 2l14 16 26 -34\" fill=\"none\" stroke=\"#fff\" stroke-width=\"12\"/></g></g><g transform=\"translate(200 214)\"><g class=\"pp\" style=\"animation-delay:1.6s\"><circle r=\"48\" fill=\"#EFCF8E\" stroke=\"hsl(var(--team-1-base))\" stroke-width=\"9\"/><text x=\"0\" y=\"14\" font-size=\"38\" fill=\"#1B173B\" direction=\"ltr\">+3</text></g></g>",
    },
  ],
  "marhala": [
    {
      caption: "اختاروا صعوبة السؤال",
      stays: 3400,
      kind: "s",
      drawing:
        "<rect x=\"220\" y=\"24\" width=\"160\" height=\"300\" rx=\"24\" fill=\"#1B173B\"/><rect x=\"231\" y=\"36\" width=\"138\" height=\"280\" rx=\"12\" fill=\"#F7F4ED\" stroke=\"none\"/><path d=\"M231 72v-24a12 12 0 0 1 12 -12h114a12 12 0 0 1 12 12v24z\" fill=\"hsl(var(--team-1-base))\" stroke=\"none\"/><text data-ar=\"\" x=\"300\" y=\"62\" font-size=\"20\" fill=\"#fff\">الفريق الأول</text><g transform=\"translate(300 118)\"><g class=\"pp\" style=\"animation-delay:0.3s\"><rect x=\"-60.0\" y=\"-22.0\" width=\"120\" height=\"44\" rx=\"22.0\" fill=\"#fff\" stroke-width=\"4\"/><text data-ar=\"\" x=\"0\" y=\"7.92\" font-size=\"22\" fill=\"#1B173B\">سهل</text></g></g><g transform=\"translate(300 174)\"><g class=\"pp\" style=\"animation-delay:0.5s\"><rect x=\"-60.0\" y=\"-22.0\" width=\"120\" height=\"44\" rx=\"22.0\" fill=\"#fff\" stroke-width=\"4\"/><text data-ar=\"\" x=\"0\" y=\"7.92\" font-size=\"22\" fill=\"#1B173B\">وسط</text></g></g><g transform=\"translate(300 230)\"><g class=\"pp\" style=\"animation-delay:0.9s\"><rect x=\"-60.0\" y=\"-22.0\" width=\"120\" height=\"44\" rx=\"22.0\" fill=\"hsl(var(--team-1-base))\" stroke-width=\"4\"/><text data-ar=\"\" x=\"0\" y=\"7.92\" font-size=\"22\" fill=\"#fff\">صعب</text></g></g><g transform=\"translate(112 230)\"><g class=\"pp\" style=\"animation-delay:1.5s\"><rect x=\"-75.0\" y=\"-22.0\" width=\"150\" height=\"44\" rx=\"22.0\" fill=\"#EFCF8E\" stroke-width=\"5\"/><text data-ar=\"\" x=\"0\" y=\"7.56\" font-size=\"21\" fill=\"#1B173B\">4 إلى 6 خطوات</text></g></g>",
    },
    {
      caption: "جاوبوا من جوالكم",
      stays: 3200,
      kind: "s",
      drawing:
        "<text data-ar=\"\" x=\"300\" y=\"60\" font-size=\"34\" fill=\"#fff\">سؤال صعب</text><g transform=\"translate(420 134)\"><g class=\"pp\" style=\"animation-delay:0.3s\"><rect x=\"-104\" y=\"-29\" width=\"208\" height=\"58\" rx=\"29\" fill=\"#fff\"/><rect x=\"-60\" y=\"-7\" width=\"120\" height=\"14\" rx=\"7\" fill=\"#CFC5F0\" stroke=\"none\"/></g></g><g transform=\"translate(180 134)\"><g class=\"pp\" style=\"animation-delay:0.45s\"><rect x=\"-104\" y=\"-29\" width=\"208\" height=\"58\" rx=\"29\" fill=\"#fff\"/><rect x=\"-60\" y=\"-7\" width=\"120\" height=\"14\" rx=\"7\" fill=\"#CFC5F0\" stroke=\"none\"/></g></g><g transform=\"translate(420 210)\"><g class=\"pp\" style=\"animation-delay:1.3s\"><rect x=\"-104\" y=\"-29\" width=\"208\" height=\"58\" rx=\"29\" fill=\"#1C8A57\"/><g transform=\"translate(64 0)\"><g transform=\"scale(0.55)\"><path d=\"M-20 2l14 16 26 -34\" fill=\"none\" stroke=\"#fff\" stroke-width=\"12\"/></g></g><rect x=\"-70\" y=\"-7\" width=\"100\" height=\"14\" rx=\"7\" fill=\"#fff\" stroke=\"none\" opacity=\".85\"/></g></g><g transform=\"translate(180 210)\"><g class=\"pp\" style=\"animation-delay:0.75s\"><rect x=\"-104\" y=\"-29\" width=\"208\" height=\"58\" rx=\"29\" fill=\"#fff\"/><rect x=\"-60\" y=\"-7\" width=\"120\" height=\"14\" rx=\"7\" fill=\"#CFC5F0\" stroke=\"none\"/></g></g>",
    },
    {
      caption: "النرد يمشّيكم، والسلّم يرفعكم",
      stays: 5600,
      kind: "stage",
      drawing:
        "<path d=\"M442 252 L380 252 L318 252 L256 252 L194 252 L132 252 L70 252 L70 162 L132 162 L194 162 L256 162 L318 162 L380 162 L442 162 L442 72 L380 72 L318 72 L256 72 L194 72 L132 72 L70 72\" fill=\"none\" stroke=\"#CFC5F0\" stroke-width=\"16\"/><circle cx=\"442\" cy=\"252\" r=\"18\" fill=\"#fff\" stroke-width=\"4\"/><circle cx=\"380\" cy=\"252\" r=\"18\" fill=\"#fff\" stroke-width=\"4\"/><circle cx=\"318\" cy=\"252\" r=\"18\" fill=\"#fff\" stroke-width=\"4\"/><circle cx=\"256\" cy=\"252\" r=\"18\" fill=\"#fff\" stroke-width=\"4\"/><circle cx=\"194\" cy=\"252\" r=\"18\" fill=\"#fff\" stroke-width=\"4\"/><circle cx=\"132\" cy=\"252\" r=\"18\" fill=\"#fff\" stroke-width=\"4\"/><circle cx=\"70\" cy=\"252\" r=\"18\" fill=\"#fff\" stroke-width=\"4\"/><circle cx=\"70\" cy=\"162\" r=\"18\" fill=\"#fff\" stroke-width=\"4\"/><circle cx=\"132\" cy=\"162\" r=\"18\" fill=\"#fff\" stroke-width=\"4\"/><circle cx=\"194\" cy=\"162\" r=\"18\" fill=\"#fff\" stroke-width=\"4\"/><circle cx=\"256\" cy=\"162\" r=\"18\" fill=\"#fff\" stroke-width=\"4\"/><circle cx=\"318\" cy=\"162\" r=\"18\" fill=\"#fff\" stroke-width=\"4\"/><circle cx=\"380\" cy=\"162\" r=\"18\" fill=\"#fff\" stroke-width=\"4\"/><circle cx=\"442\" cy=\"162\" r=\"18\" fill=\"#fff\" stroke-width=\"4\"/><circle cx=\"442\" cy=\"72\" r=\"18\" fill=\"#fff\" stroke-width=\"4\"/><circle cx=\"380\" cy=\"72\" r=\"18\" fill=\"#fff\" stroke-width=\"4\"/><circle cx=\"318\" cy=\"72\" r=\"18\" fill=\"#fff\" stroke-width=\"4\"/><circle cx=\"256\" cy=\"72\" r=\"18\" fill=\"#fff\" stroke-width=\"4\"/><circle cx=\"194\" cy=\"72\" r=\"18\" fill=\"#fff\" stroke-width=\"4\"/><circle cx=\"132\" cy=\"72\" r=\"18\" fill=\"#fff\" stroke-width=\"4\"/><circle cx=\"70\" cy=\"72\" r=\"18\" fill=\"#EFCF8E\" stroke-width=\"4\"/><path d=\"M64 81V61l14 5 -14 6\" fill=\"#1B173B\" stroke-width=\"3\"/><path d=\"M132 252L256 162\" fill=\"none\" stroke=\"#1C8A57\" stroke-width=\"12\" /><path d=\"M132 252L256 162\" fill=\"none\" stroke=\"#fff\" stroke-width=\"12\" stroke-dasharray=\"3 13\" stroke-linecap=\"butt\"/><g transform=\"translate(256 156)\"><g class=\"hop5\"><circle r=\"15\" fill=\"hsl(var(--team-1-base))\"/></g></g><g transform=\"translate(530 150)\"><g class=\"die\" style=\"animation-delay:0.3s\"><rect x=\"-36\" y=\"-36\" width=\"72\" height=\"72\" rx=\"16\" fill=\"#fff\"/><circle cx=\"-17\" cy=\"-17\" r=\"7\" fill=\"#1B173B\" stroke=\"none\"/><circle cx=\"17\" cy=\"-17\" r=\"7\" fill=\"#1B173B\" stroke=\"none\"/><circle cx=\"0\" cy=\"0\" r=\"7\" fill=\"#1B173B\" stroke=\"none\"/><circle cx=\"-17\" cy=\"17\" r=\"7\" fill=\"#1B173B\" stroke=\"none\"/><circle cx=\"17\" cy=\"17\" r=\"7\" fill=\"#1B173B\" stroke=\"none\"/></g></g>",
    },
  ],
  "moving-xo": [
    {
      caption: "جاوبوا صح",
      stays: 3000,
      kind: "s",
      drawing:
        "<text data-ar=\"\" x=\"300\" y=\"66\" font-size=\"38\" fill=\"#fff\">كم ضلع للمثلث؟</text><g transform=\"translate(330 176)\"><g class=\"pp\" style=\"animation-delay:0.5s\"><rect x=\"-75.0\" y=\"-38.0\" width=\"150\" height=\"76\" rx=\"38.0\" fill=\"#fff\" stroke-width=\"5\"/><text x=\"0\" y=\"15.84\" font-size=\"44\" fill=\"#1B173B\">3</text></g></g><g transform=\"translate(206 176)\"><g class=\"pp\" style=\"animation-delay:1.2s\"><circle r=\"38\" fill=\"#1C8A57\"/><path d=\"M-20 2l14 16 26 -34\" fill=\"none\" stroke=\"#fff\" stroke-width=\"12\"/></g></g>",
    },
    {
      caption: "وحطّوا علامتكم",
      stays: 4200,
      ...HERO_SCENES["moving-xo"],
    },
    {
      caption: "ثلاث على خط وفزتوا",
      stays: 3600,
      kind: "s",
      drawing:
        "<rect x=\"207\" y=\"56\" width=\"58\" height=\"58\" rx=\"10\" fill=\"#fff\"/><rect x=\"207\" y=\"120\" width=\"58\" height=\"58\" rx=\"10\" fill=\"#fff\"/><rect x=\"207\" y=\"184\" width=\"58\" height=\"58\" rx=\"10\" fill=\"#fff\"/><rect x=\"271\" y=\"56\" width=\"58\" height=\"58\" rx=\"10\" fill=\"#fff\"/><rect x=\"271\" y=\"120\" width=\"58\" height=\"58\" rx=\"10\" fill=\"#fff\"/><rect x=\"271\" y=\"184\" width=\"58\" height=\"58\" rx=\"10\" fill=\"#fff\"/><rect x=\"335\" y=\"56\" width=\"58\" height=\"58\" rx=\"10\" fill=\"#fff\"/><rect x=\"335\" y=\"120\" width=\"58\" height=\"58\" rx=\"10\" fill=\"#fff\"/><rect x=\"335\" y=\"184\" width=\"58\" height=\"58\" rx=\"10\" fill=\"#fff\"/><g transform=\"translate(236 85)\"><g class=\"pp\" style=\"animation-delay:0.2s\"><path d=\"M-14 -14L14 14M14 -14L-14 14\" fill=\"none\" stroke=\"hsl(var(--team-2-base))\" stroke-width=\"9\"/></g></g><g transform=\"translate(364 213)\"><g class=\"pp\" style=\"animation-delay:0.2s\"><path d=\"M-14 -14L14 14M14 -14L-14 14\" fill=\"none\" stroke=\"hsl(var(--team-2-base))\" stroke-width=\"9\"/></g></g><g transform=\"translate(364 149)\"><g class=\"pp\" style=\"animation-delay:0.2s\"><circle r=\"16\" fill=\"none\" stroke=\"hsl(var(--team-1-base))\" stroke-width=\"9\"/></g></g><g transform=\"translate(300 149)\"><g class=\"pp\" style=\"animation-delay:0.2s\"><circle r=\"16\" fill=\"none\" stroke=\"hsl(var(--team-1-base))\" stroke-width=\"9\"/></g></g><g transform=\"translate(236 149)\"><g class=\"pp\" style=\"animation-delay:1.0s\"><circle r=\"16\" fill=\"none\" stroke=\"hsl(var(--team-1-base))\" stroke-width=\"9\"/></g></g><g transform=\"translate(300 149)\"><g class=\"pp\" style=\"animation-delay:1.7s\"><path d=\"M-108 0h216\" fill=\"none\" stroke=\"#EFCF8E\" stroke-width=\"11\"/></g></g>",
    },
  ],
  "combo": [
    {
      caption: "كل صح يكبّر رصيدكم",
      stays: 4200,
      kind: "combo",
      drawing:
        "<circle cx=\"150\" cy=\"196\" r=\"34\" fill=\"#F7F4ED\"/><text x=\"150\" y=\"206.2\" font-size=\"26\" fill=\"#1B173B\" direction=\"ltr\">×1</text><circle cx=\"262\" cy=\"170\" r=\"46\" fill=\"#F7F4ED\"/><text x=\"262\" y=\"183.8\" font-size=\"35\" fill=\"#1B173B\" direction=\"ltr\">×2</text><circle cx=\"408\" cy=\"128\" r=\"68\" fill=\"#EFCF8E\"/><text x=\"408\" y=\"148.4\" font-size=\"53\" fill=\"#1B173B\" direction=\"ltr\">×3</text><path d=\"M190 176l22 -8M316 148l22 -10\" fill=\"none\" stroke=\"#fff\" stroke-width=\"5\" stroke-dasharray=\"1 11\"/><rect x=\"120\" y=\"244\" width=\"150\" height=\"46\" rx=\"14\" fill=\"#F7F4ED\"/><text data-ar=\"\" x=\"195\" y=\"276\" font-size=\"26\" fill=\"#1B173B\">ثبّت</text><rect x=\"330\" y=\"244\" width=\"150\" height=\"46\" rx=\"14\" fill=\"hsl(var(--team-1-base))\"/><text data-ar=\"\" x=\"405\" y=\"276\" font-size=\"26\" fill=\"#fff\">كمّل</text>",
    },
    {
      caption: "تثبّتون ولا تكمّلون؟",
      stays: 3400,
      kind: "s",
      drawing:
        "<rect x=\"220\" y=\"24\" width=\"160\" height=\"300\" rx=\"24\" fill=\"#1B173B\"/><rect x=\"231\" y=\"36\" width=\"138\" height=\"280\" rx=\"12\" fill=\"#F7F4ED\" stroke=\"none\"/><path d=\"M231 72v-24a12 12 0 0 1 12 -12h114a12 12 0 0 1 12 12v24z\" fill=\"hsl(var(--team-1-base))\" stroke=\"none\"/><text data-ar=\"\" x=\"300\" y=\"62\" font-size=\"20\" fill=\"#fff\">الفريق الأول</text><g transform=\"translate(300 124)\"><g class=\"pp\" style=\"animation-delay:0.3s\"><circle r=\"36\" fill=\"#EFCF8E\"/><text x=\"0\" y=\"10.2\" font-size=\"30\" fill=\"#1B173B\" direction=\"ltr\">×3</text></g></g><g transform=\"translate(300 200)\"><g class=\"pp\" style=\"animation-delay:0.9s\"><rect x=\"-60.0\" y=\"-23.0\" width=\"120\" height=\"46\" rx=\"23.0\" fill=\"#EFCF8E\" stroke-width=\"4\"/><text data-ar=\"\" x=\"0\" y=\"7.92\" font-size=\"22\" fill=\"#1B173B\">ثبّت</text></g></g><g transform=\"translate(300 256)\"><g class=\"pp\" style=\"animation-delay:1.2s\"><rect x=\"-60.0\" y=\"-23.0\" width=\"120\" height=\"46\" rx=\"23.0\" fill=\"hsl(var(--team-1-base))\" stroke-width=\"4\"/><text data-ar=\"\" x=\"0\" y=\"7.92\" font-size=\"22\" fill=\"#fff\">كمّل</text></g></g>",
    },
    {
      caption: "الغلطة تطيّر الرصيد كله",
      stays: 3800,
      kind: "s",
      drawing:
        "<g transform=\"translate(470 150)\"><g class=\"pp\" style=\"animation-delay:0.3s\"><circle r=\"62\" fill=\"#EFCF8E\"/><text x=\"0\" y=\"15.64\" font-size=\"46\" fill=\"#1B173B\" direction=\"ltr\">×3</text></g></g><g transform=\"translate(0 0)\"><g class=\"pp\" style=\"animation-delay:0.8s\"><path d=\"M411 150h-52m16 -14l-16 14 16 14\" fill=\"none\" stroke=\"#fff\" stroke-width=\"6\"/></g></g><g transform=\"translate(300 150)\"><g class=\"pp\" style=\"animation-delay:1.1s\"><circle r=\"44\" fill=\"#C22645\"/><path d=\"M-17 -17L17 17M17 -17L-17 17\" fill=\"none\" stroke=\"#fff\" stroke-width=\"12\"/></g></g><g transform=\"translate(0 0)\"><g class=\"pp\" style=\"animation-delay:1.6s\"><path d=\"M241 150h-52m16 -14l-16 14 16 14\" fill=\"none\" stroke=\"#fff\" stroke-width=\"6\"/></g></g><g transform=\"translate(130 150)\"><g class=\"pp\" style=\"animation-delay:1.9s\"><circle r=\"62\" fill=\"#D5D5DE\"/><text x=\"0\" y=\"19.04\" font-size=\"56\" fill=\"#1B173B\" direction=\"ltr\">0</text></g></g>",
    },
  ],
  "qassa-athar": [
    {
      caption: "فيه حيوان مخفي",
      stays: 2800,
      kind: "s",
      drawing:
        "<g transform=\"translate(300 152)\"><g class=\"pp\" style=\"animation-delay:0.3s\"><rect x=\"-92\" y=\"-104\" width=\"184\" height=\"208\" rx=\"24\" fill=\"#fff\"/><text x=\"0\" y=\"44\" font-size=\"130\" fill=\"#CFC5F0\">؟</text></g></g><g transform=\"translate(470 152)\"><g class=\"pp\" style=\"animation-delay:0.9s\"><circle r=\"30\" fill=\"hsl(var(--team-1-base))\" stroke=\"#fff\" stroke-width=\"6\"/></g></g><g transform=\"translate(130 152)\"><g class=\"pp\" style=\"animation-delay:1.1s\"><circle r=\"30\" fill=\"hsl(var(--team-2-base))\" stroke=\"#fff\" stroke-width=\"6\"/></g></g>",
    },
    {
      caption: "اختاروا حيوان من جوالكم",
      stays: 3200,
      kind: "s",
      drawing:
        "<rect x=\"220\" y=\"24\" width=\"160\" height=\"300\" rx=\"24\" fill=\"#1B173B\"/><rect x=\"231\" y=\"36\" width=\"138\" height=\"280\" rx=\"12\" fill=\"#F7F4ED\" stroke=\"none\"/><path d=\"M231 72v-24a12 12 0 0 1 12 -12h114a12 12 0 0 1 12 12v24z\" fill=\"hsl(var(--team-1-base))\" stroke=\"none\"/><text data-ar=\"\" x=\"300\" y=\"62\" font-size=\"20\" fill=\"#fff\">الفريق الأول</text><g transform=\"translate(300 112)\"><g class=\"pp\" style=\"animation-delay:0.3s\"><rect x=\"-60.0\" y=\"-20.0\" width=\"120\" height=\"40\" rx=\"20.0\" fill=\"#fff\" stroke-width=\"4\"/><text data-ar=\"\" x=\"0\" y=\"7.56\" font-size=\"21\" fill=\"#1B173B\">فيل</text></g></g><g transform=\"translate(300 160)\"><g class=\"pp\" style=\"animation-delay:0.9s\"><rect x=\"-60.0\" y=\"-20.0\" width=\"120\" height=\"40\" rx=\"20.0\" fill=\"hsl(var(--team-1-base))\" stroke-width=\"4\"/><text data-ar=\"\" x=\"0\" y=\"7.56\" font-size=\"21\" fill=\"#fff\">أسد</text></g></g><g transform=\"translate(300 208)\"><g class=\"pp\" style=\"animation-delay:0.4s\"><rect x=\"-60.0\" y=\"-20.0\" width=\"120\" height=\"40\" rx=\"20.0\" fill=\"#fff\" stroke-width=\"4\"/><text data-ar=\"\" x=\"0\" y=\"7.56\" font-size=\"21\" fill=\"#1B173B\">صقر</text></g></g><g transform=\"translate(300 256)\"><g class=\"pp\" style=\"animation-delay:0.5s\"><rect x=\"-60.0\" y=\"-20.0\" width=\"120\" height=\"40\" rx=\"20.0\" fill=\"#fff\" stroke-width=\"4\"/><text data-ar=\"\" x=\"0\" y=\"7.56\" font-size=\"21\" fill=\"#1B173B\">جمل</text></g></g>",
    },
    {
      caption: "كل تخمين يكشف دليل للفريقين",
      stays: 4800,
      kind: "s",
      drawing:
        "<g transform=\"translate(476 104)\"><g class=\"pp\" style=\"animation-delay:0.3s\"><rect x=\"-64\" y=\"-28\" width=\"128\" height=\"56\" rx=\"28\" fill=\"#fff\" stroke=\"hsl(var(--team-1-base))\" stroke-width=\"8\"/><text data-ar=\"\" x=\"0\" y=\"10\" font-size=\"26\" fill=\"#1B173B\">أسد</text></g></g><g transform=\"translate(366 104)\"><g class=\"pp\" style=\"animation-delay:0.65s\"><rect x=\"-30\" y=\"-26\" width=\"60\" height=\"52\" rx=\"14\" fill=\"#1C8A57\"/><g transform=\"scale(0.55)\"><path d=\"M-20 2l14 16 26 -34\" fill=\"none\" stroke=\"#fff\" stroke-width=\"12\"/></g></g></g><g transform=\"translate(292 104)\"><g class=\"pp\" style=\"animation-delay:0.9s\"><rect x=\"-30\" y=\"-26\" width=\"60\" height=\"52\" rx=\"14\" fill=\"#fff\"/><path d=\"M-10 -10L10 10M10 -10L-10 10\" fill=\"none\" stroke=\"#1B173B\" stroke-width=\"8\"/></g></g><g transform=\"translate(218 104)\"><g class=\"pp\" style=\"animation-delay:1.15s\"><rect x=\"-30\" y=\"-26\" width=\"60\" height=\"52\" rx=\"14\" fill=\"#fff\"/><path d=\"M-10 -10L10 10M10 -10L-10 10\" fill=\"none\" stroke=\"#1B173B\" stroke-width=\"8\"/></g></g><g transform=\"translate(144 104)\"><g class=\"pp\" style=\"animation-delay:1.4s\"><rect x=\"-30\" y=\"-26\" width=\"60\" height=\"52\" rx=\"14\" fill=\"#EFCF8E\"/><path d=\"M0 14v-28m-12 12l12 -12 12 12\" fill=\"none\" stroke-width=\"7\"/></g></g><g transform=\"translate(476 196)\"><g class=\"pp\" style=\"animation-delay:1.9s\"><rect x=\"-64\" y=\"-28\" width=\"128\" height=\"56\" rx=\"28\" fill=\"#fff\" stroke=\"hsl(var(--team-2-base))\" stroke-width=\"8\"/><text data-ar=\"\" x=\"0\" y=\"10\" font-size=\"26\" fill=\"#1B173B\">نمر</text></g></g><g transform=\"translate(366 196)\"><g class=\"pp\" style=\"animation-delay:2.25s\"><rect x=\"-30\" y=\"-26\" width=\"60\" height=\"52\" rx=\"14\" fill=\"#1C8A57\"/><g transform=\"scale(0.55)\"><path d=\"M-20 2l14 16 26 -34\" fill=\"none\" stroke=\"#fff\" stroke-width=\"12\"/></g></g></g><g transform=\"translate(292 196)\"><g class=\"pp\" style=\"animation-delay:2.5s\"><rect x=\"-30\" y=\"-26\" width=\"60\" height=\"52\" rx=\"14\" fill=\"#1C8A57\"/><g transform=\"scale(0.55)\"><path d=\"M-20 2l14 16 26 -34\" fill=\"none\" stroke=\"#fff\" stroke-width=\"12\"/></g></g></g><g transform=\"translate(218 196)\"><g class=\"pp\" style=\"animation-delay:2.75s\"><rect x=\"-30\" y=\"-26\" width=\"60\" height=\"52\" rx=\"14\" fill=\"#fff\"/><path d=\"M-10 -10L10 10M10 -10L-10 10\" fill=\"none\" stroke=\"#1B173B\" stroke-width=\"8\"/></g></g><g transform=\"translate(144 196)\"><g class=\"pp\" style=\"animation-delay:3.0s\"><rect x=\"-30\" y=\"-26\" width=\"60\" height=\"52\" rx=\"14\" fill=\"#EFCF8E\"/><path d=\"M0 -14v28m-12 -12l12 12 12 -12\" fill=\"none\" stroke-width=\"7\"/></g></g>",
    },
  ],
  "travel-call": [
    {
      caption: "المسافر يشوف صورة وكلمات ممنوعة",
      stays: 3400,
      kind: "s",
      drawing:
        "<rect x=\"220\" y=\"24\" width=\"160\" height=\"300\" rx=\"24\" fill=\"#1B173B\"/><rect x=\"231\" y=\"36\" width=\"138\" height=\"280\" rx=\"12\" fill=\"#F7F4ED\" stroke=\"none\"/><path d=\"M231 72v-24a12 12 0 0 1 12 -12h114a12 12 0 0 1 12 12v24z\" fill=\"hsl(var(--team-1-base))\" stroke=\"none\"/><text data-ar=\"\" x=\"300\" y=\"62\" font-size=\"20\" fill=\"#fff\">المسافر</text><g transform=\"translate(300 134)\"><g class=\"pp\" style=\"animation-delay:0.3s\"><rect x=\"-60\" y=\"-44\" width=\"120\" height=\"88\" rx=\"12\" fill=\"#8FD0E8\"/><path d=\"M-57 26h114v6a9 9 0 0 1 -9 9h-96a9 9 0 0 1 -9 -9z\" fill=\"#E9C887\" stroke=\"none\"/><path d=\"M-52 26L-20 -22L8 26z\" fill=\"#E7B866\" stroke-width=\"4\"/><path d=\"M-16 26L18 -34L54 26z\" fill=\"#F2CB7D\" stroke-width=\"4\"/></g></g><g transform=\"translate(300 214)\"><g class=\"pp\" style=\"animation-delay:1.2s\"><rect x=\"-55.0\" y=\"-21.0\" width=\"110\" height=\"42\" rx=\"21.0\" fill=\"#fff\" stroke-width=\"4\"/><text data-ar=\"\" x=\"0\" y=\"7.92\" font-size=\"22\" fill=\"#1B173B\">مصر</text><path d=\"M-48 14L48 -14\" stroke=\"#C22645\" stroke-width=\"7\"/></g></g>",
    },
    {
      caption: "ويكتب لفريقه",
      stays: 3400,
      kind: "s",
      drawing:
        "<rect x=\"372\" y=\"24\" width=\"160\" height=\"300\" rx=\"24\" fill=\"#1B173B\"/><rect x=\"383\" y=\"36\" width=\"138\" height=\"280\" rx=\"12\" fill=\"#F7F4ED\" stroke=\"none\"/><path d=\"M383 72v-24a12 12 0 0 1 12 -12h114a12 12 0 0 1 12 12v24z\" fill=\"hsl(var(--team-1-base))\" stroke=\"none\"/><text data-ar=\"\" x=\"452\" y=\"62\" font-size=\"20\" fill=\"#fff\">المسافر</text><g transform=\"translate(452 170)\"><g class=\"pp\" style=\"animation-delay:0.3s\"><rect x=\"-40\" y=\"-27\" width=\"80\" height=\"54\" rx=\"9\" fill=\"#fff\"/><path d=\"M-38 -23L0 8L38 -23\" fill=\"none\"/><circle cy=\"7\" r=\"9\" fill=\"hsl(var(--team-1-base))\" stroke-width=\"4\"/></g></g><rect x=\"68\" y=\"24\" width=\"160\" height=\"300\" rx=\"24\" fill=\"#1B173B\"/><rect x=\"79\" y=\"36\" width=\"138\" height=\"280\" rx=\"12\" fill=\"#F7F4ED\" stroke=\"none\"/><path d=\"M79 72v-24a12 12 0 0 1 12 -12h114a12 12 0 0 1 12 12v24z\" fill=\"hsl(var(--team-1-base))\" stroke=\"none\"/><text data-ar=\"\" x=\"148\" y=\"62\" font-size=\"20\" fill=\"#fff\">فريقه</text><g transform=\"translate(148 170)\"><g class=\"pp\" style=\"animation-delay:1.7s\"><rect x=\"-40\" y=\"-27\" width=\"80\" height=\"54\" rx=\"9\" fill=\"#fff\"/><path d=\"M-38 -23L0 8L38 -23\" fill=\"none\"/><circle cy=\"7\" r=\"9\" fill=\"hsl(var(--team-1-base))\" stroke-width=\"4\"/></g></g><g transform=\"translate(0 0)\"><g class=\"pp\" style=\"animation-delay:0.8s\"><path d=\"M386 170h-52m16 -14l-16 14 16 14\" fill=\"none\" stroke=\"#fff\" stroke-width=\"6\"/></g></g>",
    },
    {
      caption: "والفريق يحط الدبوس على مكانه",
      stays: 4600,
      kind: "s",
      drawing:
        "<rect x=\"60\" y=\"34\" width=\"480\" height=\"250\" rx=\"26\" fill=\"#17394A\"/><path d=\"M118 96q60 -44 130 -22t110 -8q70 -4 112 40t10 84q-40 24 -84 16t-70 34q-44 24 -92 -4t-76 -30q-66 -40 -40 -110z\" fill=\"#F1EAD9\"/><g transform=\"translate(236 182)\"><g class=\"pp\" style=\"animation-delay:2.0s\"><circle r=\"22\" fill=\"#EFCF8E\"/><path d=\"M0 -11l3.500 7.5 8 1 -6 5.5 1.5 8 -7 -4 -7 4 1.5 -8 -6 -5.5 8 -1z\" fill=\"#1B173B\" stroke=\"none\"/></g></g><g transform=\"translate(292 166)\"><g class=\"pp\" style=\"animation-delay:0.4s\"><path d=\"M0 0C-8 -24 -28 -34 -28 -56a28 28 0 0 1 56 0C28 -34 8 -24 0 0z\" fill=\"hsl(var(--team-1-base))\"/><circle cy=\"-56\" r=\"11\" fill=\"#fff\" stroke-width=\"4\"/></g></g><g transform=\"translate(438 150)\"><g class=\"pp\" style=\"animation-delay:1.0s\"><path d=\"M0 0C-8 -24 -28 -34 -28 -56a28 28 0 0 1 56 0C28 -34 8 -24 0 0z\" fill=\"hsl(var(--team-2-base))\"/><circle cy=\"-56\" r=\"11\" fill=\"#fff\" stroke-width=\"4\"/></g></g><g transform=\"translate(330 250)\"><g class=\"pp\" style=\"animation-delay:2.7s\"><rect x=\"-85.0\" y=\"-23.0\" width=\"170\" height=\"46\" rx=\"23.0\" fill=\"#EFCF8E\" stroke-width=\"4\"/><text data-ar=\"\" x=\"0\" y=\"7.56\" font-size=\"21\" fill=\"#1B173B\">الأقرب يكسب</text></g></g>",
    },
  ],
  "la-tahriqha": [
    {
      caption: "الشاشة تعرض اسم طبق",
      stays: 2800,
      kind: "s",
      drawing:
        "<g transform=\"translate(300 126)\"><g class=\"pp\" style=\"animation-delay:0.3s\"><path d=\"M-98 44a98 92 0 0 1 196 0z\" fill=\"#CFC5F0\"/><path d=\"M-70 24a72 66 0 0 1 40 -48\" fill=\"none\" stroke=\"#fff\" stroke-width=\"9\"/><circle cy=\"-58\" r=\"13\" fill=\"#EFCF8E\"/><rect x=\"-122\" y=\"44\" width=\"244\" height=\"20\" rx=\"10\" fill=\"#EFCF8E\"/></g></g><g transform=\"translate(300 240)\"><g class=\"pp\" style=\"animation-delay:1.1s\"><rect x=\"-105.0\" y=\"-27.0\" width=\"210\" height=\"54\" rx=\"27.0\" fill=\"#fff\" stroke-width=\"4\"/><text data-ar=\"\" x=\"0\" y=\"10.8\" font-size=\"30\" fill=\"#1B173B\">كبسة دجاج</text></g></g>",
    },
    {
      caption: "اكتبوا مكوناته من جوالكم",
      stays: 4200,
      kind: "s",
      drawing:
        "<rect x=\"220\" y=\"24\" width=\"160\" height=\"300\" rx=\"24\" fill=\"#1B173B\"/><rect x=\"231\" y=\"36\" width=\"138\" height=\"280\" rx=\"12\" fill=\"#F7F4ED\" stroke=\"none\"/><path d=\"M231 72v-24a12 12 0 0 1 12 -12h114a12 12 0 0 1 12 12v24z\" fill=\"hsl(var(--team-1-base))\" stroke=\"none\"/><text data-ar=\"\" x=\"300\" y=\"62\" font-size=\"20\" fill=\"#fff\">لا تحرقها</text><g transform=\"translate(300 104)\"><g class=\"pp\" style=\"animation-delay:0.4s\"><rect x=\"-56.0\" y=\"-20.0\" width=\"112\" height=\"40\" rx=\"20.0\" fill=\"#EFCF8E\" stroke-width=\"4\"/><text data-ar=\"\" x=\"0\" y=\"7.92\" font-size=\"22\" fill=\"#1B173B\">رز</text></g></g><g transform=\"translate(300 154)\"><g class=\"pp\" style=\"animation-delay:1.1s\"><rect x=\"-56.0\" y=\"-20.0\" width=\"112\" height=\"40\" rx=\"20.0\" fill=\"#EFCF8E\" stroke-width=\"4\"/><text data-ar=\"\" x=\"0\" y=\"7.92\" font-size=\"22\" fill=\"#1B173B\">هيل</text></g></g><g transform=\"translate(300 204)\"><g class=\"pp\" style=\"animation-delay:1.8s\"><rect x=\"-56.0\" y=\"-20.0\" width=\"112\" height=\"40\" rx=\"20.0\" fill=\"#EFCF8E\" stroke-width=\"4\"/><text data-ar=\"\" x=\"0\" y=\"7.92\" font-size=\"22\" fill=\"#1B173B\">لومي</text></g></g><g transform=\"translate(300 254)\"><g class=\"pp\" style=\"animation-delay:2.5s\"><rect x=\"-56.0\" y=\"-20.0\" width=\"112\" height=\"40\" rx=\"20.0\" fill=\"#EFCF8E\" stroke-width=\"4\"/><text data-ar=\"\" x=\"0\" y=\"7.92\" font-size=\"22\" fill=\"#1B173B\">طماطم</text></g></g>",
    },
    {
      caption: "وحدة غلط تحرق الطبق كله",
      stays: 4600,
      kind: "s",
      drawing:
        "<g transform=\"translate(446 126)\"><g class=\"pp\" style=\"animation-delay:0.3s\"><ellipse cy=\"26\" rx=\"104\" ry=\"24\" fill=\"#fff\"/><ellipse cy=\"20\" rx=\"66\" ry=\"12\" fill=\"#E4DDF7\" stroke=\"none\"/><path d=\"M-24 0q-12 -14 0 -28t0 -28M4 0q-12 -14 0 -28t0 -28M32 0q-12 -14 0 -28t0 -28\" fill=\"none\" stroke=\"#fff\" stroke-width=\"8\"/></g></g><g transform=\"translate(446 232)\"><g class=\"pp\" style=\"animation-delay:0.9s\"><rect x=\"-95.0\" y=\"-28.0\" width=\"190\" height=\"56\" rx=\"28.0\" fill=\"#EFCF8E\" stroke-width=\"4\"/><text data-ar=\"\" x=\"0\" y=\"10.44\" font-size=\"29\" fill=\"#1B173B\">كاملة؟ 7 نقاط</text></g></g><g transform=\"translate(154 130)\"><g class=\"pp\" style=\"animation-delay:1.7s\"><path d=\"M-54 -14h108v40a26 26 0 0 1 -26 26h-56a26 26 0 0 1 -26 -26z\" fill=\"#4B4466\"/><path d=\"M-54 0h-20M54 0h20\" fill=\"none\" stroke-width=\"9\"/><path d=\"M-24 -30q-12 -14 0 -28t0 -28M2 -30q-12 -14 0 -28t0 -28M28 -30q-12 -14 0 -28t0 -28\" fill=\"none\" stroke=\"#A7A2BC\" stroke-width=\"8\"/></g></g><g transform=\"translate(154 232)\"><g class=\"pp\" style=\"animation-delay:2.2s\"><rect x=\"-95.0\" y=\"-28.0\" width=\"190\" height=\"56\" rx=\"28.0\" fill=\"#C22645\" stroke-width=\"4\"/><text data-ar=\"\" x=\"0\" y=\"9.0\" font-size=\"25\" fill=\"#fff\">وحدة غلط؟ احترق</text></g></g>",
    },
  ],
};
