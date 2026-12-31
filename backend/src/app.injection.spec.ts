import type { InjectionToken } from '@nestjs/common';
import {
  OPTIONAL_DEPS_METADATA,
  PARAMTYPES_METADATA,
  SELF_DECLARED_DEPS_METADATA,
} from '@nestjs/common/constants';
import type { NestContainer } from '@nestjs/core';
import type { Module } from '@nestjs/core/injector/module';
import { getConnectionToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { createConnection } from 'mongoose';
import { SongSoundClipService } from './modules/content-engine/application/song-sound-clip.service';
import { SongSoundQuestionService } from './modules/content-engine/application/song-sound-question.service';
import { ItunesSongPreviewDiscoveryProvider } from './modules/content-engine/infrastructure/itunes-song-preview.discovery';
import { YoutubeSongSearchProvider } from './modules/content-engine/infrastructure/youtube-song-search.provider';

/**
 * The real server, put together by Nest itself; only the database connection is
 * never opened. `@Optional() store?: Store | null` compiles to a parameter of
 * type Object: Nest finds nothing for it and says nothing. Until 2026-12-31
 * production had never asked the song store or YouTube for a sound question.
 */
describe('the server as Nest puts it together', () => {
  let app: TestingModule;

  beforeAll(async () => {
    process.env.JWT_SECRET ??= 'unit-test-secret';
    process.env.MONGODB_URI ??= 'mongodb://127.0.0.1:1/akwaan_test';
    const { AppModule } = await import('./app.module');
    app = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(getConnectionToken())
      .useValue(createConnection())
      .compile();
  }, 120_000);

  it('hands the song store and YouTube to the sound questions', () => {
    const store = app.get(ItunesSongPreviewDiscoveryProvider, {
      strict: false,
    });
    const youtube = app.get(YoutubeSongSearchProvider, { strict: false });
    const questions = app.get(SongSoundQuestionService, { strict: false });
    const clips = app.get(SongSoundClipService, { strict: false });
    expect(questions).toMatchObject({ store, youtube });
    expect(clips).toMatchObject({ store });
  });

  it('leaves no optional dependency out in silence', () => {
    const { container } = app as unknown as { container: NestContainer };
    const missing = new Set<string>();
    let read = 0;
    for (const module of container.getModules().values())
      for (const { metatype, inject } of [
        ...module.providers.values(),
        ...module.controllers.values(),
        ...module.injectables.values(),
      ]) {
        if (typeof metatype !== 'function' || inject) continue;
        for (const [index, token] of optionalTokens(metatype)) {
          read += 1;
          if (token === Object || !isProvided(token, module))
            missing.add(`${metatype.name}[${index}] ${nameOf(token)}`);
        }
      }
    expect(read).toBeGreaterThan(100);
    // Each has a default of its own: a clock, a signal, a transport only a test
    // replaces, and the options of two Nest libraries.
    expect(
      [...missing].filter((one) => !/ MULTER_MODULE_OPTIONS$/.test(one)).sort(),
    ).toEqual([
      'AdminActivityService[4] Symbol(OVERVIEW_CLOCK)',
      'AdminOverviewService[6] Symbol(OVERVIEW_CLOCK)',
      'ImageDownloadService[1] Symbol(IMAGE_FETCH_TRANSPORT)',
      'JwtAuthGuard[0] AuthModuleOptions',
      'PresenceOwnershipService[8] Symbol(PRESENCE_SIGNAL_PROCESS)',
      'SafePageReader[1] Object',
    ]);
  });
});

/** What Nest looks up for each optional constructor parameter of a class. */
function optionalTokens(type: object): Array<[number, InjectionToken]> {
  const list = <T>(key: string) =>
    (Reflect.getMetadata(key, type) ?? []) as T[];
  const types = list<InjectionToken>(PARAMTYPES_METADATA);
  const named = new Map(
    list<{ index: number; param: InjectionToken }>(
      SELF_DECLARED_DEPS_METADATA,
    ).map(({ index, param }) => [index, param]),
  );
  return list<number>(OPTIONAL_DEPS_METADATA).map((index) => {
    const token = named.get(index) ?? types[index];
    return [
      index,
      typeof token === 'object' && 'forwardRef' in token
        ? (token as { forwardRef: () => InjectionToken }).forwardRef()
        : token,
    ];
  });
}

const nameOf = (token: InjectionToken): string =>
  typeof token === 'function' ? token.name : String(token);

/** Nest's own lookup: the module, then what the modules it imports export. */
function isProvided(
  token: InjectionToken,
  module: Module,
  seen = new Set<Module>(),
): boolean {
  if (module.providers.has(token)) return true;
  return [...module.imports].some((imported) => {
    if (seen.has(imported)) return false;
    seen.add(imported);
    const passesOn = [...imported.imports].some((inner) =>
      imported.exports.has(inner.metatype),
    );
    return (
      (imported.exports.has(token) || passesOn) &&
      isProvided(token, imported, seen)
    );
  });
}
