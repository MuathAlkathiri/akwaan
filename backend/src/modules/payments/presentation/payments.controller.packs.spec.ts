import { PaymentsController } from './payments.controller';
import { StartPurchase } from '../application/start-purchase.use-case';
import { FulfilPurchase } from '../application/fulfil-purchase.use-case';
import { LaunchCampaignService } from '../../entitlements/application/launch-campaign.service';

function controller(
  status: {
    open: boolean;
    endsAt?: string;
    inviteOnly?: true;
  },
  weekly = 3,
) {
  return new PaymentsController(
    { catalogue: () => [] } as unknown as StartPurchase,
    {} as FulfilPurchase,
    {
      status: () => status,
      salesOpen: () => false,
      weeklyLimit: async () => weekly,
    } as unknown as LaunchCampaignService,
  );
}

describe('the shop catalogue during the closed beta', () => {
  it('tells the screen that play is by invitation', async () => {
    const packs = await controller({
      open: true,
      endsAt: 'x',
      inviteOnly: true,
    }).packs();
    expect(packs).toMatchObject({ inviteOnly: true, selling: false });
    // And promises no free week beside it.
    expect(packs).not.toHaveProperty('weeklyFreeMatches');
  });

  it('says nothing about invitations when the beta switch is off', async () => {
    expect(
      await controller({ open: true, endsAt: 'x' }).packs(),
    ).not.toHaveProperty('inviteOnly');
  });
});

describe('what a visitor is told is free each week', () => {
  it.each([0, 3])('is the number the operator set (%i)', async (weekly) => {
    expect(
      await controller({ open: true, endsAt: 'x' }, weekly).packs(),
    ).toMatchObject({ weeklyFreeMatches: weekly });
  });

  it('is nothing once the campaign is over', async () => {
    expect(await controller({ open: false }).packs()).not.toHaveProperty(
      'weeklyFreeMatches',
    );
  });
});
