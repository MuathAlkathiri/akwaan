import {
  BadRequestException,
  RequestMethod,
  ServiceUnavailableException,
  ValidationPipe,
} from '@nestjs/common';
import {
  GUARDS_METADATA,
  METHOD_METADATA,
  PATH_METADATA,
} from '@nestjs/common/constants';
import { ROLES_KEY } from '../../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { UserRole } from '../../users/schemas/user.schema';
import { AuthoringContextUnavailableError } from '../application/authoring-context.service';
import { EngineAutopilotService } from '../application/engine-autopilot.service';
import type { AutopilotSettingsPatch } from '../domain/autopilot.types';
import { ContentEngineAutopilotController } from './content-engine-autopilot.controller';
import {
  AutopilotResumeDto,
  AutopilotSettingsDto,
} from './content-engine-autopilot.dto';

/** The global pipe the application installs. */
const pipe = new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
});
const body = <T>(metatype: new () => T, value: unknown): Promise<T> =>
  pipe.transform(value, { type: 'body', metatype });

const CELL = { worldKey: 'food', scopeKey: 'coffee', mechanicKey: 'closest' };

describe('ContentEngineAutopilotController', () => {
  it('has three routes, all of them behind an Admin sign-in', () => {
    const controller = ContentEngineAutopilotController;
    expect(Reflect.getMetadata(ROLES_KEY, controller)).toEqual([
      UserRole.ADMIN,
    ]);
    expect(Reflect.getMetadata(GUARDS_METADATA, controller)).toEqual([
      JwtAuthGuard,
      RolesGuard,
    ]);
    expect(Reflect.getMetadata(PATH_METADATA, controller)).toBe(
      'admin/content-engine/autopilot',
    );
    const routes = (['read', 'update', 'resume'] as const).map((name) => {
      const handler = controller.prototype[name];
      // Nothing on the route itself loosens the guard above it.
      expect(Reflect.getMetadata(ROLES_KEY, handler)).toBeUndefined();
      expect(Reflect.getMetadata(GUARDS_METADATA, handler)).toBeUndefined();
      return [
        Reflect.getMetadata(METHOD_METADATA, handler),
        Reflect.getMetadata(PATH_METADATA, handler),
      ];
    });
    expect(routes).toEqual([
      [RequestMethod.GET, '/'],
      [RequestMethod.PATCH, '/'],
      [RequestMethod.POST, 'resume'],
    ]);
  });

  it('answers the same view from all three, in data', async () => {
    const view = { serverKey: true };
    const autopilot = {
      view: jest.fn(async () => view),
      update: jest.fn(async () => view),
      resume: jest.fn(async () => view),
    };
    const controller = new ContentEngineAutopilotController(
      autopilot as unknown as EngineAutopilotService,
    );
    await expect(controller.read()).resolves.toEqual({ data: view });
    const patch = await body(AutopilotSettingsDto, { dailySearches: 300 });
    await expect(controller.update(patch)).resolves.toEqual({ data: view });
    expect(autopilot.update).toHaveBeenCalledWith({ dailySearches: 300 });
    const target = await body(AutopilotResumeDto, { ...CELL, familyKey: 'x' });
    await expect(controller.resume(target)).resolves.toEqual({ data: view });
    expect(autopilot.resume).toHaveBeenCalledWith({ ...CELL, familyKey: 'x' });
  });

  it.each([
    ['an unknown field', { matchesPerDay: 4 }],
    ['a switch that is not a boolean', { enabled: 'yes' }],
    ['a number sent as text', { dailyMoneySar: '7' }],
    ['an emptied list', { mechanicKeys: null }],
    ['a list that is not of names', { excludedWorldKeys: [7] }],
  ])('refuses %s in a change', async (_name, value) => {
    await expect(body(AutopilotSettingsDto, value)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('refuses to bring back a cell that is not named whole', async () => {
    await expect(
      body(AutopilotResumeDto, { ...CELL, scopeKey: '' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      body(AutopilotResumeDto, { ...CELL, familyKey: '' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('says in Arabic what is wrong with a number, and saves nothing', async () => {
    const saveSettings = jest.fn();
    const controller = new ContentEngineAutopilotController(
      new EngineAutopilotService(
        {} as never,
        { saveSettings } as never,
        {} as never,
        {} as never,
        {} as never,
        {} as never,
        {} as never,
      ),
    );
    const send = async (patch: AutopilotSettingsPatch) =>
      controller
        .update(await body(AutopilotSettingsDto, patch))
        .catch((error: BadRequestException) => [
          error.getStatus(),
          error.getResponse(),
        ]);
    expect(await send({ dailyMoneySar: 51 })).toEqual([
      400,
      {
        code: 'AUTOPILOT_SETTINGS_INVALID',
        message: 'السقف اليومي للموديل لازم يكون بين 1 و50',
      },
    ]);
    expect(await send({ stockTarget: 7.5 })).toEqual([
      400,
      {
        code: 'AUTOPILOT_SETTINGS_INVALID',
        message: 'هدف المخزون لازم يكون رقم صحيح',
      },
    ]);
    expect(saveSettings).not.toHaveBeenCalled();
  });

  it('turns an unavailable authoring context into 503', async () => {
    const down = jest.fn(async () => {
      throw new AuthoringContextUnavailableError('AUTHORING_MANIFEST_MISSING');
    });
    const controller = new ContentEngineAutopilotController({
      view: down,
      update: down,
      resume: down,
    } as unknown as EngineAutopilotService);
    for (const answer of [
      controller.read(),
      controller.update({}),
      controller.resume(CELL),
    ]) {
      await expect(answer).rejects.toBeInstanceOf(ServiceUnavailableException);
    }
  });
});
