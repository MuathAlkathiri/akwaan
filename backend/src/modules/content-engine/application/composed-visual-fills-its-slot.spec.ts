import { ComposedVisualService } from './composed-visual.service';
import { resolveMediaRequirements } from '../domain/media-requirements';

/**
 * A composed family satisfies its mechanic's picture slot with its own board.
 *
 * Sixty lineup cards under القنبلة showed their board and could not be
 * approved: "ما فيه صورة مرفقة للسؤال" on a card whose picture was on screen
 * (owner, 2026-12-01). The drawing went into the draft, and the slot the
 * mechanic requires stayed `planned` for ever, because the plan was only
 * filled when the slot's `acquisition` allowed `generate` — and القنبلة's
 * forbids it, since its subject is a real person and a drawn likeness is not
 * one. A composed family is the case that rule was never about.
 */
describe('a composed board and the slot its mechanic requires', () => {
  it('is the gameplay picture القنبلة asks for, whatever its acquisition says', () => {
    const slot = resolveMediaRequirements({
      mechanicKey: 'bomb',
      scopeKey: 'champions-league',
    }).find((entry) => entry.targetPath === 'media');

    expect(slot).toBeDefined();
    expect(slot!.purpose).toBe('gameplay');
    expect(slot!.required).toBe(true);
    // The rule that made the picture unusable: the slot refuses `generate`,
    // and the composer used to fill the plan only where it was allowed.
    expect(slot!.acquisition).not.toContain('generate');
  });

  it('draws, stores and enters the picture in the plan as cleared and ours', async () => {
    const ingestion = {
      ingestBytes: jest.fn(async () => ({
        status: 'resolved',
        asset: { url: '/uploads/x.png', mimetype: 'image/png', width: 1, height: 1, sha256: 'a' },
        provenance: { acquisition: 'generate' },
      })),
    };
    const service = new ComposedVisualService(
      { toPng: async () => Buffer.from('png') } as never,
      ingestion as never,
    );

    const candidate = await service.compose(
      'lineup-flags',
      'job:0',
      { mechanicKey: 'bomb', scopeKey: 'champions-league' },
      undefined,
      { seed: 'job', ordinal: 0 },
    );

    const plan = (candidate.mediaPlan ?? []) as unknown as Array<
      Record<string, unknown>
    >;
    const filled = plan.find((entry) => entry.slotKey === 'item-image');
    expect(filled).toBeDefined();
    expect(filled!.status).toBe('resolved');
    // Ours, and cleared: nobody has to acknowledge rights on our own drawing.
    expect((filled!.rights as { status?: string })?.status).toBe('CLEARED');
    // And the same asset the draft shows, so the card and the gate agree.
    expect((filled!.asset as { url?: string })?.url).toBe('/uploads/x.png');
  });
});
