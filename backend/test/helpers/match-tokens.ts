import { randomUUID } from 'crypto';
import { INestApplication } from '@nestjs/common';
import { TokenLedgerService } from '../../src/modules/entitlements/application/token-ledger.service';

/**
 * Gives a test account enough tokens for a whole suite.
 *
 * Starting a Match costs one unless the launch campaign's weekly free ones
 * cover it, so a suite that starts dozens would stop working part-way through,
 * for a reason that has nothing to do with what it tests.
 */
export async function giveMatchTokens(
  app: INestApplication,
  accountId: string,
  amount = 500,
): Promise<void> {
  await app.get(TokenLedgerService, { strict: false }).grant({
    accountId,
    amount,
    reason: 'admin.grant',
    idempotencyKey: `test:${randomUUID()}`,
  });
}
