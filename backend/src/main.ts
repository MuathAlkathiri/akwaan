// First import: records process start before the application modules load.
import './common/diagnostics/process-start.marker';
import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SwaggerModule } from '@nestjs/swagger';
import { INestApplication } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import express from 'express';
import { join } from 'path';
import { AppModule } from './app.module';
import { parseTrustProxy } from './common/http/trust-proxy';
import {
  configureApiApplication,
  createOpenApiDocument,
} from './common/swagger/swagger.config';
import { LightIoAdapter } from './common/websockets/light-io.adapter';
import {
  corsOriginDelegate,
  resolveCorsOrigins,
} from './common/config/cors-origins';
import {
  MEDIA_OBJECT_STORAGE,
  type MediaObjectStorage,
  normalizeKey,
} from './common/uploads/media-object-storage';
import {
  completeStartup,
  markStartupStep,
  startStartupWatchdog,
  stopStartupWatchdog,
  traceStartupStep,
} from './common/diagnostics/startup-diagnostics';

const DEFAULT_PORT = 3000;
const MAX_PORT_FALLBACK_ATTEMPTS = 10;
/** Managed hosts route traffic in over a private interface, never loopback. */
const HOST = '0.0.0.0';

function getPort(): number {
  const configuredPort = process.env.PORT;

  if (!configuredPort) {
    return DEFAULT_PORT;
  }

  const port = Number(configuredPort);

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(
      `Invalid PORT value "${configuredPort}". Please set PORT to a number between 1 and 65535.`,
    );
  }

  return port;
}

function isAddressInUseError(error: unknown): error is NodeJS.ErrnoException {
  return (
    error instanceof Error &&
    'code' in error &&
    (error as NodeJS.ErrnoException).code === 'EADDRINUSE'
  );
}

async function listen(app: INestApplication, port: number): Promise<number> {
  const shouldTryFallbackPorts = process.env.NODE_ENV !== 'production';
  const lastPortToTry = shouldTryFallbackPorts
    ? Math.min(port + MAX_PORT_FALLBACK_ATTEMPTS, 65535)
    : port;

  for (let currentPort = port; currentPort <= lastPortToTry; currentPort += 1) {
    try {
      await app.listen(currentPort, HOST);
      return currentPort;
    } catch (error) {
      if (!isAddressInUseError(error) || currentPort === lastPortToTry) {
        throw error;
      }

      Logger.warn(
        `Port ${currentPort} is already in use. Trying port ${
          currentPort + 1
        }...`,
        'Bootstrap',
      );
    }
  }

  return port;
}

async function bootstrap() {
  markStartupStep('modules loaded');
  startStartupWatchdog();
  // Creates the module graph, connects the database and constructs every
  // provider. Startup hooks run later, inside app.listen().
  const app = await traceStartupStep('NestFactory.create', () =>
    // `rawBody` is for webhooks: a provider that signs its deliveries signs the
    // bytes it sent, and a re-serialised body is not those bytes.
    NestFactory.create<NestExpressApplication>(AppModule, { rawBody: true }),
  );
  // Closest `voice-mimic` submits base64-encoded audio clips (up to 350 KB raw
  // ≈ 480 KB JSON), which exceeds Express's default 100 KB JSON limit. Using
  // Nest's `useBodyParser` preserves `rawBody: true` for signed webhooks.
  app.useBodyParser('json', { limit: '1mb' });
  const configService = app.get(ConfigService);

  // Only when configured: unset keeps Express's default (trust no proxy).
  const trustProxy = parseTrustProxy(configService.get<string>('TRUST_PROXY'));
  if (trustProxy !== undefined) {
    (app.getHttpAdapter().getInstance() as express.Express).set(
      'trust proxy',
      trustProxy,
    );
    Logger.log(`trust proxy = ${String(trustProxy)}`, 'Bootstrap');
  }

  const uploadsRoot =
    configService.get<string>('UPLOADS_DIR') ?? join(process.cwd(), 'uploads');

  app.use('/uploads', express.static(uploadsRoot));

  // Anything the local disk does not have is served from the mirror. On a host
  // with an ephemeral filesystem that is every pre-existing asset, which is how
  // the BETA plays media the DB still points at as `/uploads/...` — no document
  // rewrite, no frontend change.
  const objectStorage = app.get<MediaObjectStorage>(MEDIA_OBJECT_STORAGE);
  app.use(
    '/uploads',
    (
      request: express.Request,
      response: express.Response,
      next: express.NextFunction,
    ) => {
      const target = objectStorage.publicUrl(
        normalizeKey(decodeURIComponent(request.path)),
      );
      if (!target) {
        next();
        return;
      }
      response.redirect(302, target);
    },
  );

  // Nothing a signed-in player gets back is cacheable by anyone else.
  //
  // RFC 9111 already forbids a shared cache from storing a response to a request
  // carrying `Authorization`, so this is belt to that braces — but the game is
  // played on phones behind carrier proxies and company networks, and a cached
  // snapshot served to the wrong player is the one bug nobody could reproduce.
  // Saying it out loud costs a header.
  app.use(
    (
      request: express.Request,
      response: express.Response,
      next: express.NextFunction,
    ) => {
      if (request.headers.authorization) {
        response.setHeader('Cache-Control', 'no-store');
      }
      next();
    },
  );

  // The framework's calling card, of no use to anyone but somebody matching
  // versions to exploits.
  (app.getHttpAdapter().getInstance() as express.Express).disable(
    'x-powered-by',
  );

  app.enableCors({
    origin: corsOriginDelegate(),
    credentials: true,
  });

  configureApiApplication(app);
  app.useWebSocketAdapter(new LightIoAdapter(app));

  // Off by default in production. The document enumerates every admin mutation
  // and its payload shape — useful locally, an operational map of the API for
  // anyone who finds the BETA URL.
  const swaggerFlag = configService.get<string>('SWAGGER_ENABLED');
  const swaggerEnabled =
    process.env.NODE_ENV === 'production'
      ? swaggerFlag === 'true'
      : swaggerFlag !== 'false';
  if (swaggerEnabled) {
    SwaggerModule.setup('api', app, createOpenApiDocument(app));
  }

  const port = await traceStartupStep(
    'app.listen (runs onModuleInit and onApplicationBootstrap first)',
    () => listen(app, getPort()),
  );
  Logger.log(`Listening on ${HOST}:${port}`, 'Bootstrap');
  completeStartup();
  Logger.log(
    `CORS allowlist: ${resolveCorsOrigins().join(', ') || '(empty)'}`,
    'Bootstrap',
  );
  Logger.log(
    swaggerEnabled ? 'Swagger UI mounted at /api' : 'Swagger UI disabled',
    'Bootstrap',
  );
}

// On failure, stop the watchdog and rethrow the same error, so the process
// fails exactly as before (an unhandled rejection).
bootstrap().catch((error: unknown) => {
  stopStartupWatchdog();
  throw error;
});
