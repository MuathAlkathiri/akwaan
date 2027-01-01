import { INestApplication } from '@nestjs/common';
import { getConnectionToken } from '@nestjs/mongoose';
import { Test, TestingModuleBuilder } from '@nestjs/testing';
import type { Connection } from 'mongoose';
import { AllExceptionsFilter } from '../../src/common/filters/http-exception.filter';
import { configureApiApplication } from '../../src/common/swagger/swagger.config';
import { LightIoAdapter } from '../../src/common/websockets/light-io.adapter';
import { requireSafeTestDatabaseUri } from './test-database';
import { MatchSetupContentCheck } from '../../src/modules/match/application/match-setup-content-check.service';

export async function createIntegrationTestApp(options?: {
  configure?: (builder: TestingModuleBuilder) => TestingModuleBuilder;
  env?: Record<string, string>;
  /**
   * Run the content check at Match creation (owner, 2026-12-15): four Scopes
   * must fill every board position for the account, or creation is refused.
   *
   * Off unless a suite asks for it. The lifecycle suites seed content only for
   * the mechanic they exercise, and several create a Match with deliberately
   * empty positions to prove a launch is refused — fixtures written before the
   * rule. The check itself is covered by its own unit and integration tests.
   */
  contentCheckAtCreation?: boolean;
}): Promise<INestApplication> {
  process.env.NODE_ENV = 'test';
  // The `_test` safety guard, and the base every suite starts from. A suite that
  // wants its own database overrides this through `options.env` below.
  process.env.MONGODB_URI = requireSafeTestDatabaseUri();
  process.env.JWT_SECRET = process.env.JWT_SECRET ?? 'integration-test-secret';
  delete process.env.ADMIN_EMAIL;
  delete process.env.ADMIN_PASSWORD;
  Object.assign(process.env, options?.env);

  const { AppModule } = await import('../../src/app.module');
  const created = Test.createTestingModule({ imports: [AppModule] });
  const builder = options?.contentCheckAtCreation
    ? created
    : created.overrideProvider(MatchSetupContentCheck).useValue({
        assertOccurrences: () => Promise.resolve(),
        phonesQuestions: () => Promise.resolve(undefined),
      });
  const moduleRef = await (options?.configure?.(builder) ?? builder).compile();
  const app = moduleRef.createNestApplication();
  configureApiApplication(app);
  app.useWebSocketAdapter(new LightIoAdapter(app));
  app.useGlobalFilters(new AllExceptionsFilter());
  await app.init();
  // Mongoose builds every model's indexes in the background after boot. On a
  // fresh suite database those builds hold collection locks, and a test's first
  // transaction can then fail with a transient `LockTimeout` and be retried by
  // the driver — re-running a test callback whose side effects already happened.
  // Hand the app over only once the indexes are in place.
  const connection = app.get<Connection>(getConnectionToken());
  await Promise.all(
    connection.modelNames().map((name) => connection.model(name).init()),
  );
  await listenOnLoopback(app);
  return app;
}

/**
 * Binds the suite's HTTP server once, to 127.0.0.1 on an OS-assigned port.
 *
 * Handed a server that is not listening, Supertest calls `listen(0)` — a
 * wildcard bind — for every request, then sends that request to
 * `127.0.0.1:<port>`. A wildcard bind can succeed on a port another local
 * process already holds on 127.0.0.1 specifically, and the more specific socket
 * then receives the request: tests saw 404/400 responses that this app never
 * sent. Binding to 127.0.0.1 itself makes such a port unavailable to us, and a
 * server that is already listening is reused by Supertest instead of rebound.
 *
 * `app.close()` in each suite's teardown closes this server.
 */
export async function listenOnLoopback(app: INestApplication): Promise<void> {
  await app.listen(0, '127.0.0.1');
}
