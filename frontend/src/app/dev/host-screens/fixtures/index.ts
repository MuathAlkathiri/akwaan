import type { MechanicBenchFixture } from "./types";
import { readYourOpponent } from "./read-your-opponent";
import { top5 } from "./top-5";
import { closest } from "./closest";
import { oneClue } from "./one-clue";
import { rakkibha } from "./rakkibha";
import { combo } from "./combo";
import { bomb } from "./bomb";
import { marhala } from "./marhala";
import { oddPiece } from "./odd-piece";
import { laqatha } from "./laqatha";
import { ekshifni } from "./ekshifni";
import { laTahriqha } from "./la-tahriqha";
import { eraser } from "./eraser";
import { travelCall } from "./travel-call";
import { firstNote } from "./first-note";
import { movingXo } from "./moving-xo";
import { qassaAthar } from "./qassa-athar";

/**
 * Every mechanic on the host bench, by its runtime mode key. The board draws
 * its twelve positions from this list in order.
 */
export const BENCH_MECHANICS: Record<string, MechanicBenchFixture> =
  Object.fromEntries(
    [
      readYourOpponent,
      top5,
      closest,
      oneClue,
      rakkibha,
      combo,
      bomb,
      marhala,
      oddPiece,
      laqatha,
      ekshifni,
      laTahriqha,
      travelCall,
      eraser,
      firstNote,
      movingXo,
      qassaAthar,
    ].map((fixture) => [fixture.modeKey, fixture]),
  );
