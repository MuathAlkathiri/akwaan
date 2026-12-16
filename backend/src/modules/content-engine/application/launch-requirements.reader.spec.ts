import { Module } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ChallengeLauncherRegistry } from '../../match/application/challenge-launcher.registry';
import { LaunchRequirementsReader } from './launch-requirements.reader';

/** Holds the registry without exporting it, as the Match module may. */
@Module({ providers: [ChallengeLauncherRegistry] })
class LaunchersModule {}

@Module({ providers: [LaunchRequirementsReader] })
class EngineModule {}

describe('LaunchRequirementsReader', () => {
  it('reads a launcher registered in another module of the application', async () => {
    const app = await Test.createTestingModule({
      imports: [EngineModule, LaunchersModule],
    }).compile();
    const launchRequirements = {
      contentItemCount: 0,
      minContentItemCount: 10,
    };
    app.get(ChallengeLauncherRegistry, { strict: false }).register({
      key: 'bomb',
      supports: (input: { challengeTypeSlug: string }) =>
        input.challengeTypeSlug === 'bomb',
      launchRequirements,
    } as never);
    const reader = app.get(LaunchRequirementsReader, { strict: false });

    expect(reader.find('bomb')).toBe(launchRequirements);
    expect(reader.find('unknown')).toBeNull();
  });

  it('answers nothing where the Match module is absent', async () => {
    const app = await Test.createTestingModule({
      imports: [EngineModule],
    }).compile();
    expect(
      app.get(LaunchRequirementsReader, { strict: false }).find('bomb'),
    ).toBeNull();
  });
});
