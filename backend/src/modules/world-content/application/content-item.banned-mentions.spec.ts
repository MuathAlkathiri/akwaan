import { Types } from 'mongoose';
import { ContentItemCompatibilityPolicy } from '../domain/content-item-compatibility.policy';
import { ContentItemStatus } from '../domain/world-content.constants';
import { WorldContentValidationError } from '../domain/world-content.errors';
import { ContentItemService } from './content-item.service';

/** Hand-written and Admin items never meet the engine's screen. */
describe('ContentItemService refuses a mention of Israel', () => {
  const scopeId = new Types.ObjectId();
  const worldId = new Types.ObjectId();
  const payload = (label: string) => ({
    mode: 'multiple_choice',
    options: [
      { id: 'a', label: { ar: 'اليابان' } },
      { id: 'b', label: { ar: label } },
    ],
    correctOptionId: 'a',
  });
  const stored = (label: string) => ({
    _id: new Types.ObjectId(),
    scopeId,
    worldId,
    prompt: { ar: 'أي منتخب فاز؟' },
    compatibleChallengeTypeIds: [],
    answerPayload: payload(label),
    isReusableAcrossSessions: false,
    status: ContentItemStatus.DRAFT,
  });
  const setup = (existing = stored('قطر')) => {
    const repository = {
      create: jest.fn((item: object) =>
        Promise.resolve({ _id: new Types.ObjectId(), ...item }),
      ),
      findById: jest.fn(() => Promise.resolve(existing)),
      updateById: jest.fn((_id: string, item: object) =>
        Promise.resolve({ ...existing, ...item }),
      ),
    };
    const service = new ContentItemService(
      repository as never,
      { findById: () => Promise.resolve({ _id: scopeId, worldId }) } as never,
      { findById: () => Promise.resolve(null) } as never,
      { findByIds: () => Promise.resolve([]) } as never,
      new ContentItemCompatibilityPolicy(),
      {} as never,
    );
    return { repository, service };
  };
  const dto = (label: string) =>
    ({
      scopeId: String(scopeId),
      prompt: { ar: 'أي منتخب فاز؟' },
      compatibleChallengeTypeIds: [],
      answerPayload: payload(label),
    }) as never;
  const refused = async (write: Promise<unknown>) => {
    const error: unknown = await write.then(
      () => null,
      (reason: unknown) => reason,
    );
    expect(error).toBeInstanceOf(WorldContentValidationError);
    expect(
      (error as WorldContentValidationError).issues.map(({ code }) => code),
    ).toEqual(['MENTIONS_ISRAEL']);
  };

  it('on create, even as a draft', async () => {
    const { repository, service } = setup();
    await refused(service.create(dto('إسرائيل')));
    expect(repository.create).not.toHaveBeenCalled();
  });

  it('on edit', async () => {
    const { repository, service } = setup();
    await refused(
      service.update('x', { answerPayload: payload('إسرائيل') } as never),
    );
    expect(repository.updateById).not.toHaveBeenCalled();
  });

  it('but saves an item without it', async () => {
    const { repository, service } = setup();
    await service.create(dto('قطر'));
    expect(repository.create).toHaveBeenCalled();
  });

  it('and lets an old item that has it be archived', async () => {
    const { repository, service } = setup(stored('إسرائيل'));
    await service.update('x', { status: ContentItemStatus.ARCHIVED } as never);
    expect(repository.updateById).toHaveBeenCalled();
  });
});
