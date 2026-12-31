import 'reflect-metadata';
import {
  OPTIONAL_DEPS_METADATA,
  PARAMTYPES_METADATA,
  SELF_DECLARED_DEPS_METADATA,
} from '@nestjs/common/constants';
import { ContentEngineModule } from './content-engine.module';

/**
 * `@Optional() store?: Store | null` compiles to a parameter of type Object:
 * Nest finds nothing for it, and being optional, says nothing. On 2026-12-31
 * production had never asked the song store or YouTube for a sound question.
 */
it('no optional dependency of the engine is silently left out', () => {
  const providers = (
    Reflect.getMetadata('providers', ContentEngineModule) as unknown[]
  ).filter(
    (one): one is { name: string } & object => typeof one === 'function',
  );
  expect(providers.length).toBeGreaterThan(30);
  const unreadable = providers.flatMap((provider) => {
    const list = (key: string) =>
      (Reflect.getMetadata(key, provider) ?? []) as unknown[];
    const types = list(PARAMTYPES_METADATA);
    const named = new Set(
      (list(SELF_DECLARED_DEPS_METADATA) as Array<{ index: number }>).map(
        ({ index }) => index,
      ),
    );
    return (list(OPTIONAL_DEPS_METADATA) as number[])
      .filter((index) => types[index] === Object && !named.has(index))
      .map((index) => `${provider.name}[${index}]`);
  });
  // Its transport has a default of its own; only tests give another.
  expect(unreadable).toEqual(['SafePageReader[1]']);
});
