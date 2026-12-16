import {
  braveDiscoveryKey,
  commonsDiscoveryEnabled,
  resolveEngineMediaFlags,
  serperDiscoveryKey,
} from './engine-media-flags';

const config = (values: Record<string, string>) => ({
  get: <T = string>(key: string) => values[key] as T | undefined,
});

describe('resolveEngineMediaFlags', () => {
  it('defaults every media switch off', () => {
    expect(resolveEngineMediaFlags(config({}))).toEqual({
      enrichment: false,
      imageGeneration: false,
      imageEditing: false,
      imageSegmentation: false,
      wigoloDiscovery: false,
    });
    expect(resolveEngineMediaFlags(undefined)).toEqual({
      enrichment: false,
      imageGeneration: false,
      imageEditing: false,
      imageSegmentation: false,
      wigoloDiscovery: false,
    });
  });

  it('ignores child switches unless enrichment and the engine are both on', () => {
    expect(
      resolveEngineMediaFlags(
        config({
          ENGINE_IMAGE_GENERATION_ENABLED: 'true',
          ENGINE_IMAGE_EDITING_ENABLED: 'true',
          ENGINE_IMAGE_SEGMENTATION_ENABLED: 'true',
          ENGINE_MEDIA_DISCOVERY_WIGOLO_ENABLED: 'true',
          ENGINE_MEDIA_ENRICHMENT_ENABLED: 'true',
        }),
      ),
    ).toEqual({
      enrichment: false,
      imageGeneration: false,
      imageEditing: false,
      imageSegmentation: false,
      wigoloDiscovery: false,
    });
    expect(
      resolveEngineMediaFlags(
        config({
          CONTENT_ENGINE_ENABLED: 'true',
          ENGINE_IMAGE_GENERATION_ENABLED: 'true',
          ENGINE_IMAGE_EDITING_ENABLED: 'true',
          ENGINE_IMAGE_SEGMENTATION_ENABLED: 'true',
        }),
      ),
    ).toEqual({
      enrichment: false,
      imageGeneration: false,
      imageEditing: false,
      imageSegmentation: false,
      wigoloDiscovery: false,
    });
  });

  it('enables each switch independently once its parents are on', () => {
    expect(
      resolveEngineMediaFlags(
        config({
          CONTENT_ENGINE_ENABLED: 'on',
          ENGINE_MEDIA_ENRICHMENT_ENABLED: '1',
          ENGINE_MEDIA_DISCOVERY_WIGOLO_ENABLED: 'yes',
        }),
      ),
    ).toEqual({
      enrichment: true,
      imageGeneration: false,
      imageEditing: false,
      imageSegmentation: false,
      wigoloDiscovery: true,
    });

    expect(
      resolveEngineMediaFlags(
        config({
          CONTENT_ENGINE_ENABLED: 'true',
          ENGINE_MEDIA_ENRICHMENT_ENABLED: 'true',
          ENGINE_IMAGE_EDITING_ENABLED: '1',
          ENGINE_IMAGE_SEGMENTATION_ENABLED: 'yes',
        }),
      ),
    ).toEqual({
      enrichment: true,
      imageGeneration: false,
      imageEditing: true,
      imageSegmentation: true,
      wigoloDiscovery: false,
    });
  });

  it('treats unrecognized values as off', () => {
    expect(
      resolveEngineMediaFlags(
        config({
          CONTENT_ENGINE_ENABLED: 'true',
          ENGINE_MEDIA_ENRICHMENT_ENABLED: 'enabled',
        }),
      ).enrichment,
    ).toBe(false);
  });
});

describe('commonsDiscoveryEnabled', () => {
  const on = {
    CONTENT_ENGINE_ENABLED: 'true',
    ENGINE_MEDIA_ENRICHMENT_ENABLED: 'true',
    ENGINE_MEDIA_DISCOVERY_COMMONS_ENABLED: 'true',
  };

  it('is off by default and with no configuration at all', () => {
    expect(commonsDiscoveryEnabled(config({}))).toBe(false);
    expect(commonsDiscoveryEnabled(undefined)).toBe(false);
  });

  it('needs the engine, enrichment and its own switch together', () => {
    expect(commonsDiscoveryEnabled(config(on))).toBe(true);
    for (const missing of Object.keys(on)) {
      const partial: Record<string, string> = { ...on };
      delete partial[missing];
      expect(commonsDiscoveryEnabled(config(partial))).toBe(false);
    }
  });

  it('does not change what may fill a slot automatically', () => {
    expect(resolveEngineMediaFlags(config(on))).toEqual({
      enrichment: true,
      imageGeneration: false,
      imageEditing: false,
      imageSegmentation: false,
      wigoloDiscovery: false,
    });
  });
});

describe('serperDiscoveryKey & braveDiscoveryKey', () => {
  const enrichmentOn = {
    CONTENT_ENGINE_ENABLED: 'true',
    ENGINE_MEDIA_ENRICHMENT_ENABLED: 'true',
  };

  it('returns Serper key only when enrichment is on', () => {
    expect(
      serperDiscoveryKey(
        config({ ENGINE_MEDIA_DISCOVERY_SERPER_API_KEY: 'sk-1' }),
      ),
    ).toBeNull();
    expect(
      serperDiscoveryKey(
        config({
          ...enrichmentOn,
          ENGINE_MEDIA_DISCOVERY_SERPER_API_KEY: ' sk-1 ',
        }),
      ),
    ).toBe('sk-1');
  });

  it('keeps Brave paused unless ENGINE_MEDIA_DISCOVERY_BRAVE_ENABLED is truthy', () => {
    expect(
      braveDiscoveryKey(
        config({
          ...enrichmentOn,
          ENGINE_MEDIA_DISCOVERY_BRAVE_API_KEY: 'bk-1',
        }),
      ),
    ).toBeNull();
    expect(
      braveDiscoveryKey(
        config({
          ...enrichmentOn,
          ENGINE_MEDIA_DISCOVERY_BRAVE_ENABLED: 'true',
          ENGINE_MEDIA_DISCOVERY_BRAVE_API_KEY: 'bk-1',
        }),
      ),
    ).toBe('bk-1');
  });
});
