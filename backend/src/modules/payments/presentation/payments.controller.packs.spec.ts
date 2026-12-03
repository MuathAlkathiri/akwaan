import { PaymentsController } from './payments.controller';
import { StartPurchase } from '../application/start-purchase.use-case';
import { FulfilPurchase } from '../application/fulfil-purchase.use-case';
import { LaunchCampaignService } from '../../entitlements/application/launch-campaign.service';

function controller(status: {
  open: boolean;
  endsAt?: string;
  inviteOnly?: true;
}) {
  return new PaymentsController(
    { catalogue: () => [] } as unknown as StartPurchase,
    {} as FulfilPurchase,
    {
      status: () => status,
      salesOpen: () => false,
    } as unknown as LaunchCampaignService,
  );
}

describe('the shop catalogue during the closed beta', () => {
  it('tells the screen that play is by invitation', () => {
    expect(
      controller({ open: true, endsAt: 'x', inviteOnly: true }).packs(),
    ).toMatchObject({ inviteOnly: true, selling: false });
  });

  it('says nothing about invitations when the beta switch is off', () => {
    expect(controller({ open: true, endsAt: 'x' }).packs()).not.toHaveProperty(
      'inviteOnly',
    );
  });
});
