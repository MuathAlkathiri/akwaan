import { Injectable } from '@nestjs/common';
import {
  CORE_ROUND_RUNTIME_PLUGIN,
  GameplayModePlugin,
} from './gameplay-mode.plugin';
import { LiveSessionDomainError } from './live-session.errors';
import { BOMB_GAMEPLAY_PLUGIN } from './bomb-gameplay.plugin';
import { RYO_GAMEPLAY_PLUGIN } from './ryo-gameplay.plugin';
import { TOP5_KEEP_OR_GIVE_PLUGIN } from './top5-keep-or-give.plugin';
import { TOP5_TRAPS_PLUGIN } from './top5-traps.plugin';
import { RAKKIBHA_PLUGIN } from './rakkibha.plugin';
import { COMBO_GAMEPLAY_PLUGIN } from './combo-gameplay.plugin';
import { CLOSEST_GAMEPLAY_PLUGIN } from './closest-gameplay.plugin';
import { ONE_CLUE_GAMEPLAY_PLUGIN } from './one-clue-gameplay.plugin';
import { MARHALA_GAMEPLAY_PLUGIN } from './marhala-gameplay.plugin';
import { ODD_PIECE_HOTSPOT_GAMEPLAY_PLUGIN } from './odd-piece-hotspot-gameplay.plugin';
import { LAQATHA_GAMEPLAY_PLUGIN } from './laqatha-gameplay.plugin';
import { FIRST_NOTE_GAMEPLAY_PLUGIN } from './first-note-gameplay.plugin';
import { EKSHIFNI_GAMEPLAY_PLUGIN } from './ekshifni-gameplay.plugin';
import { LA_TAHRIQHA_GAMEPLAY_PLUGIN } from './la-tahriqha-gameplay.plugin';
import { MOVING_XO_GAMEPLAY_PLUGIN } from './moving-xo-gameplay.plugin';
import { QASSA_ATHAR_GAMEPLAY_PLUGIN } from './qassa-athar-gameplay.plugin';
import { TRAVEL_CALL_GAMEPLAY_PLUGIN } from './travel-call-gameplay.plugin';
import { ERASER_GAMEPLAY_PLUGIN } from './eraser-gameplay.plugin';

@Injectable()
export class GameplayModeRegistry {
  private readonly plugins = new Map<string, GameplayModePlugin>([
    [
      this.registryKey(
        CORE_ROUND_RUNTIME_PLUGIN.key,
        CORE_ROUND_RUNTIME_PLUGIN.version,
      ),
      CORE_ROUND_RUNTIME_PLUGIN,
    ],
    [
      this.registryKey(BOMB_GAMEPLAY_PLUGIN.key, BOMB_GAMEPLAY_PLUGIN.version),
      BOMB_GAMEPLAY_PLUGIN,
    ],
    [
      this.registryKey(RYO_GAMEPLAY_PLUGIN.key, RYO_GAMEPLAY_PLUGIN.version),
      RYO_GAMEPLAY_PLUGIN,
    ],
    [
      this.registryKey(
        TOP5_KEEP_OR_GIVE_PLUGIN.key,
        TOP5_KEEP_OR_GIVE_PLUGIN.version,
      ),
      TOP5_KEEP_OR_GIVE_PLUGIN,
    ],
    // Version 1 stays only so a challenge that was running when the rules
    // changed can finish; nothing starts it any more.
    [
      this.registryKey(TOP5_TRAPS_PLUGIN.key, TOP5_TRAPS_PLUGIN.version),
      TOP5_TRAPS_PLUGIN,
    ],
    [
      this.registryKey(RAKKIBHA_PLUGIN.key, RAKKIBHA_PLUGIN.version),
      RAKKIBHA_PLUGIN,
    ],
    [
      this.registryKey(
        CLOSEST_GAMEPLAY_PLUGIN.key,
        CLOSEST_GAMEPLAY_PLUGIN.version,
      ),
      CLOSEST_GAMEPLAY_PLUGIN,
    ],
    [
      this.registryKey(
        COMBO_GAMEPLAY_PLUGIN.key,
        COMBO_GAMEPLAY_PLUGIN.version,
      ),
      COMBO_GAMEPLAY_PLUGIN,
    ],
    [
      this.registryKey(
        ONE_CLUE_GAMEPLAY_PLUGIN.key,
        ONE_CLUE_GAMEPLAY_PLUGIN.version,
      ),
      ONE_CLUE_GAMEPLAY_PLUGIN,
    ],
    [
      this.registryKey(
        MARHALA_GAMEPLAY_PLUGIN.key,
        MARHALA_GAMEPLAY_PLUGIN.version,
      ),
      MARHALA_GAMEPLAY_PLUGIN,
    ],
    [
      this.registryKey(
        ODD_PIECE_HOTSPOT_GAMEPLAY_PLUGIN.key,
        ODD_PIECE_HOTSPOT_GAMEPLAY_PLUGIN.version,
      ),
      ODD_PIECE_HOTSPOT_GAMEPLAY_PLUGIN,
    ],
    [
      this.registryKey(
        LAQATHA_GAMEPLAY_PLUGIN.key,
        LAQATHA_GAMEPLAY_PLUGIN.version,
      ),
      LAQATHA_GAMEPLAY_PLUGIN,
    ],
    [
      this.registryKey(
        FIRST_NOTE_GAMEPLAY_PLUGIN.key,
        FIRST_NOTE_GAMEPLAY_PLUGIN.version,
      ),
      FIRST_NOTE_GAMEPLAY_PLUGIN,
    ],
    [
      this.registryKey(
        EKSHIFNI_GAMEPLAY_PLUGIN.key,
        EKSHIFNI_GAMEPLAY_PLUGIN.version,
      ),
      EKSHIFNI_GAMEPLAY_PLUGIN,
    ],
    [
      this.registryKey(
        LA_TAHRIQHA_GAMEPLAY_PLUGIN.key,
        LA_TAHRIQHA_GAMEPLAY_PLUGIN.version,
      ),
      LA_TAHRIQHA_GAMEPLAY_PLUGIN,
    ],
    [
      this.registryKey(
        TRAVEL_CALL_GAMEPLAY_PLUGIN.key,
        TRAVEL_CALL_GAMEPLAY_PLUGIN.version,
      ),
      TRAVEL_CALL_GAMEPLAY_PLUGIN,
    ],
    [
      this.registryKey(
        ERASER_GAMEPLAY_PLUGIN.key,
        ERASER_GAMEPLAY_PLUGIN.version,
      ),
      ERASER_GAMEPLAY_PLUGIN,
    ],
    [
      this.registryKey(
        MOVING_XO_GAMEPLAY_PLUGIN.key,
        MOVING_XO_GAMEPLAY_PLUGIN.version,
      ),
      MOVING_XO_GAMEPLAY_PLUGIN,
    ],
    [
      this.registryKey(
        QASSA_ATHAR_GAMEPLAY_PLUGIN.key,
        QASSA_ATHAR_GAMEPLAY_PLUGIN.version,
      ),
      QASSA_ATHAR_GAMEPLAY_PLUGIN,
    ],
  ]);

  /**
   * Every registered mechanic.
   *
   * Exists so lifecycle guarantees can be asserted across the whole registry
   * rather than mechanic by mechanic — a new plugin is then covered the moment
   * it is registered, instead of when somebody remembers to extend a list.
   */
  all(): GameplayModePlugin[] {
    return [...this.plugins.values()];
  }

  resolve(key: string, version: number): GameplayModePlugin {
    const plugin = this.plugins.get(this.registryKey(key, version));
    if (!plugin) {
      throw new LiveSessionDomainError(
        'GAMEPLAY_PLUGIN_NOT_FOUND',
        `Gameplay plugin "${key}" version ${version} is not registered`,
      );
    }
    return plugin;
  }

  private registryKey(key: string, version: number): string {
    return `${key}:${version}`;
  }
}
