import { Injectable } from '@nestjs/common';
import { ModuleRef } from '@nestjs/core';
import {
  ChallengeLauncherRegistry,
  type MatchChallengeLaunchRequirements,
} from '../../match/application/challenge-launcher.registry';

/**
 * What a challenge needs to play, from the Match module's launcher registry.
 *
 * Looked up in the running application rather than imported as a module: the
 * engine also runs without the Match module (its integration suites), where
 * no challenge has a launcher.
 */
@Injectable()
export class LaunchRequirementsReader {
  constructor(private readonly moduleRef: ModuleRef) {}

  find(challengeTypeSlug: string): MatchChallengeLaunchRequirements | null {
    let registry: ChallengeLauncherRegistry;
    try {
      registry = this.moduleRef.get(ChallengeLauncherRegistry, {
        strict: false,
      });
    } catch {
      return null;
    }
    return registry.find({ challengeTypeSlug })?.launchRequirements ?? null;
  }
}
