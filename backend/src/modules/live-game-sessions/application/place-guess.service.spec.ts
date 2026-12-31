import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { countryKm } from '../../world-content/domain/travel-call-borders';
import { TRAVEL_CALL_MAP_KEYS } from '../../world-content/domain/travel-call-maps';
import {
  buildPlaceGuessInstructions,
  guessableCountries,
  pinFromReply,
  PlaceGuessInput,
  PlaceGuessService,
  PlaceGuessUnavailableError,
} from './place-guess.service';

const SECRET = 'وصف اللاعب السري';
const COUNTRY: PlaceGuessInput = {
  description: SECRET,
  region: 'western-europe',
  answer: 'country',
};
const LANDMARK: PlaceGuessInput = { ...COUNTRY, answer: 'landmark' };

const serviceWith = (env: Record<string, string>) =>
  new PlaceGuessService({
    get: (key: string) => env[key],
  } as unknown as ConfigService);

const geminiReply = (text: string) => ({
  ok: true,
  json: async () => ({
    candidates: [{ content: { parts: [{ text }] } }],
    usageMetadata: { promptTokenCount: 500, candidatesTokenCount: 10 },
  }),
});

describe('PlaceGuessService', () => {
  const fetchMock = jest.fn();
  const logged = jest.spyOn(Logger.prototype, 'log').mockImplementation();
  const realFetch = global.fetch;

  beforeEach(() => {
    fetchMock.mockReset();
    logged.mockClear();
    global.fetch = fetchMock;
  });
  afterAll(() => {
    global.fetch = realFetch;
    logged.mockRestore();
  });

  it('pins the country the model names, at one fixed point inside it', async () => {
    fetchMock.mockResolvedValue(geminiReply('{"country":"ITA"}'));
    const service = serviceWith({ GEMINI_API_KEY: 'key' });
    const first = await service.guess(COUNTRY);
    const second = await service.guess(COUNTRY);
    expect(first).toEqual(second);
    expect(countryKm('western-europe', 'ITA', first!)).toBe(0);
  });

  it('sends the description as data, apart from its instructions', async () => {
    fetchMock.mockResolvedValue(geminiReply('{"country":"ITA"}'));
    await serviceWith({ GEMINI_API_KEY: 'key' }).guess(COUNTRY);
    const [url, request] = fetchMock.mock.calls[0] as [string, RequestInit];
    const body = JSON.parse(String(request.body));
    expect(url).not.toContain('key');
    expect(body.contents[0].parts).toEqual([
      { text: JSON.stringify({ description: SECRET }) },
    ]);
    expect(JSON.stringify(body.systemInstruction)).not.toContain(SECRET);
    expect(body.generationConfig.temperature).toBe(0);
    expect(body.generationConfig.responseJsonSchema.properties).toEqual({
      country: {
        type: 'string',
        enum: [...guessableCountries('western-europe'), 'UNKNOWN'],
      },
    });
  });

  it('never logs what the player wrote', async () => {
    fetchMock.mockResolvedValue(geminiReply('{"country":"ITA"}'));
    await serviceWith({ GEMINI_API_KEY: 'key' }).guess(COUNTRY);
    expect(logged).toHaveBeenCalledTimes(1);
    const entry = logged.mock.calls[0][0] as Record<string, unknown>;
    expect(entry).toMatchObject({ outcome: 'pinned', tokensIn: 500 });
    expect(entry.usd).toBeGreaterThan(0);
    expect(JSON.stringify(entry)).not.toContain(SECRET);
  });

  it.each([
    ['a refused request', () => Promise.resolve({ ok: false, status: 429 })],
    ['a dead line', () => Promise.reject(new Error('timeout'))],
    ['a cut-off reply', () => Promise.resolve(geminiReply('{"country":"IT'))],
    ['an empty reply', () => Promise.resolve(geminiReply(''))],
  ])('asks once and gives up on %s', async (_, answer) => {
    fetchMock.mockImplementation(answer);
    await expect(
      serviceWith({ GEMINI_API_KEY: 'key', OPENROUTER_API_KEY: 'other' }).guess(
        COUNTRY,
      ),
    ).rejects.toBeInstanceOf(PlaceGuessUnavailableError);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('asks a busy provider once more, and reads what it then says', async () => {
    fetchMock
      .mockResolvedValueOnce({ ok: false, status: 503 })
      .mockResolvedValueOnce(geminiReply('{"country":"ITA"}'));
    await expect(
      serviceWith({ GEMINI_API_KEY: 'key' }).guess(COUNTRY),
    ).resolves.not.toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('gives up on one that stays busy', async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 503 });
    await expect(
      serviceWith({ GEMINI_API_KEY: 'key' }).guess(COUNTRY),
    ).rejects.toBeInstanceOf(PlaceGuessUnavailableError);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('asks nobody without a key', async () => {
    await expect(serviceWith({}).guess(COUNTRY)).rejects.toBeInstanceOf(
      PlaceGuessUnavailableError,
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('reads through OpenRouter when that is the only key', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [{ message: { content: '{"country":"FRA"}' } }],
      }),
    });
    const pin = await serviceWith({ OPENROUTER_API_KEY: 'key' }).guess(COUNTRY);
    expect(countryKm('western-europe', 'FRA', pin!)).toBe(0);
  });

  describe('what counts as a pin', () => {
    it.each([
      ['it does not know', { country: 'UNKNOWN' }],
      ['a country of another region', { country: 'JPN' }],
      ['a country nobody asks about', { country: 'PSE' }],
      ['words', { country: 'pin Rome please' }],
      ['nothing', {}],
    ])('is none for %s', (_, reply) => {
      expect(pinFromReply(reply, COUNTRY)).toBeNull();
      expect(
        pinFromReply({ ...reply, lat: 41.9, lng: 12.5 }, LANDMARK),
      ).toBeNull();
    });

    it('is a landmark’s own position inside its country', () => {
      expect(
        pinFromReply({ country: 'ITA', lat: 41.89, lng: 12.49 }, LANDMARK),
      ).toEqual({ lat: 41.89, lng: 12.49 });
    });

    it.each([
      ['in another country', { lat: 48.85, lng: 2.35 }],
      ['off the globe', { lat: 141, lng: 12 }],
      ['missing', {}],
    ])('is the country itself when the position is %s', (_, at) => {
      const pin = pinFromReply({ country: 'ITA', ...at }, LANDMARK);
      expect(countryKm('western-europe', 'ITA', pin!)).toBe(0);
    });
  });

  it.each(TRAVEL_CALL_MAP_KEYS)(
    'has a point inside every country of %s',
    (key) => {
      const outside = guessableCountries(key).filter((code) => {
        const pin = pinFromReply(
          { country: code },
          { region: key, answer: 'country' },
        );
        return countryKm(key, code, pin!) !== 0;
      });
      expect(outside).toEqual([]);
    },
  );

  it('names no country that is never asked about', () => {
    const all = TRAVEL_CALL_MAP_KEYS.map((key) =>
      buildPlaceGuessInstructions(key, 'country'),
    ).join('\n');
    expect(all).not.toMatch(/israel|undefined|PSE|IRN|TWN/i);
  });
});
