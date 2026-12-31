import 'reflect-metadata';
import { RequestMethod } from '@nestjs/common';
import { METHOD_METADATA } from '@nestjs/common/constants';
import { ROLES_KEY } from '../../../common/decorators/roles.decorator';
import { UserRole } from '../../users/schemas/user.schema';
import { ContentEngineAnswerAliasController } from '../../content-engine/presentation/content-engine-answer-alias.controller';
import { ContentEngineAutopilotController } from '../../content-engine/presentation/content-engine-autopilot.controller';
import { ContentEngineJobsController } from '../../content-engine/presentation/content-engine-jobs.controller';
import { ContentEngineMediaLibraryController } from '../../content-engine/presentation/content-engine-media-library.controller';
import {
  ContentEngineMediaFetchController,
  ContentEngineMediaFetchLinkController,
} from '../../content-engine/presentation/content-engine-media-fetch.controller';
import { ContentEngineSongLibraryController } from '../../content-engine/presentation/content-engine-song-library.controller';
import { ContentEngineTasteController } from '../../content-engine/presentation/content-engine-taste.controller';
import { ContentEngineReviewController } from '../../content-engine/presentation/content-engine-review.controller';
import { ContentEngineInventoryController } from '../../content-engine/presentation/content-engine-inventory.controller';
import { TokensController } from '../../entitlements/presentation/tokens.controller';
import { AdminMediaRightsController } from '../../media-rights/presentation/media-rights.controller';
import { DiscountCodesAdminController } from '../../payments/presentation/discount-codes.admin.controller';
import { SubscriptionsController } from '../../subscriptions/subscriptions.controller';
import { ChallengeTypesController } from '../../world-content/presentation/challenge-types.controller';
import { ContentItemsController } from '../../world-content/presentation/content-items.controller';
import {
  AdminMechanicTutorialsController,
  AdminWorldMechanicTutorialsController,
} from '../../world-content/presentation/mechanic-tutorials.controller';
import { ScopesController } from '../../world-content/presentation/scopes.controller';
import { WorldChallengeConfigurationsController } from '../../world-content/presentation/world-challenge-configurations.controller';
import { WorldsController } from '../../world-content/presentation/worlds.controller';
import { ContentSignalController } from '../../content-signal/presentation/content-signal.controller';
import { SavedVoiceClipsAdminController } from '../../live-game-sessions/presentation/saved-voice-clips-admin.controller';
import { TrialReplyPostAdminController } from '../../trial-counter/trial-reply-post.controller';
import { BombAdminController } from '../../akwaan-bomb/presentation/bomb-admin.controller';
import { AUDIT_ACTIONS } from './audit-actions';

/** Every controller that has an admin-only route today. */
const CONTROLLERS = [
  ContentEngineAnswerAliasController,
  ContentEngineAutopilotController,
  ContentEngineJobsController,
  ContentEngineMediaLibraryController,
  ContentEngineSongLibraryController,
  ContentEngineTasteController,
  ContentEngineMediaFetchController,
  ContentEngineMediaFetchLinkController,
  ContentEngineReviewController,
  ContentEngineInventoryController,
  TokensController,
  AdminMediaRightsController,
  DiscountCodesAdminController,
  SubscriptionsController,
  ChallengeTypesController,
  ContentItemsController,
  AdminMechanicTutorialsController,
  AdminWorldMechanicTutorialsController,
  ScopesController,
  WorldChallengeConfigurationsController,
  WorldsController,
  ContentSignalController,
  SavedVoiceClipsAdminController,
  TrialReplyPostAdminController,
  BombAdminController,
];

const WRITES = [
  RequestMethod.POST,
  RequestMethod.PUT,
  RequestMethod.PATCH,
  RequestMethod.DELETE,
];

function adminWrites(): string[] {
  const keys: string[] = [];
  for (const controller of CONTROLLERS) {
    const classRoles: UserRole[] | undefined = Reflect.getMetadata(
      ROLES_KEY,
      controller,
    );
    for (const name of Object.getOwnPropertyNames(controller.prototype)) {
      const handler = (
        controller.prototype as unknown as Record<string, unknown>
      )[name];
      if (name === 'constructor' || typeof handler !== 'function') continue;
      const method: RequestMethod | undefined = Reflect.getMetadata(
        METHOD_METADATA,
        handler,
      );
      if (method === undefined || !WRITES.includes(method)) continue;
      const roles: UserRole[] | undefined =
        Reflect.getMetadata(ROLES_KEY, handler) ?? classRoles;
      if (roles?.includes(UserRole.ADMIN))
        keys.push(`${controller.name}.${name}`);
    }
  }
  return keys;
}

describe('audit action catalogue', () => {
  it('names every admin-only write, so the log never shows a raw key', () => {
    const writes = adminWrites();
    expect(writes.length).toBeGreaterThan(50);
    expect(writes.filter((key) => !AUDIT_ACTIONS[key])).toEqual([]);
  });

  it('names both writes of the automatic generation', () => {
    const written = adminWrites().filter((key) => key.includes('Autopilot'));
    expect(written.sort()).toEqual([
      'ContentEngineAutopilotController.resume',
      'ContentEngineAutopilotController.update',
    ]);
    for (const key of written) expect(AUDIT_ACTIONS[key]).toBeDefined();
  });

  it('names nothing that is not an admin-only write', () => {
    const writes = new Set(adminWrites());
    expect(
      Object.keys(AUDIT_ACTIONS).filter((key) => !writes.has(key)),
    ).toEqual([]);
  });

  it('marks the five deletion routes the deletion log also records', () => {
    expect(
      Object.entries(AUDIT_ACTIONS)
        .filter(([, info]) => info.deletion)
        .map(([key]) => key)
        .sort(),
    ).toEqual([
      'ChallengeTypesController.permanentDelete',
      'ContentItemsController.permanentDelete',
      'ScopesController.permanentDelete',
      'WorldChallengeConfigurationsController.detach',
      'WorldsController.permanentDelete',
    ]);
  });
});
