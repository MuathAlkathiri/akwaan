import {
  MyInstantsAudioDiscoveryProvider,
  buildMyInstantsQueries,
  isMyInstantsAudioUrl,
  isRelevantMyInstantsFile,
  parseMyInstantsSearchHtml,
} from './myinstants-audio.discovery';

const SAMPLE_HTML = `
<div class="instant">
  <button class="small-button" onclick="play('/media/sounds/zoro-onigiri.mp3', 'loader-1', 'zoro-onigiri')"></button>
  <a href="/en/instant/zoro-onigiri/" class="instant-link link-secondary">Zoro Oni Giri</a>
</div>
<div class="instant">
  <button class="small-button" onclick="play('/media/sounds/one-piece-ringtone.mp3', 'loader-2', 'ringtone')"></button>
  <a href="/en/instant/ringtone/" class="instant-link link-secondary">One Piece Ringtone Remix</a>
</div>
<div class="instant">
  <button class="small-button" onclick="play('/media/sounds/nunca-vou-ter-uma-chance-chidori.mp3', 'loader-dub', 'pt')"></button>
  <a href="/en/instant/pt/" class="instant-link link-secondary">Nunca vou ter uma chance chidori</a>
</div>
<div class="instant">
  <button class="small-button" onclick="play('/media/sounds/naruto-sexy.mp3', 'loader-junk', 'junk')"></button>
  <a href="/en/instant/junk/" class="instant-link link-secondary">naruto sexy</a>
</div>
<div class="instant">
  <button class="small-button" onclick="play('/media/sounds/zoro-santoryu.mp3', 'loader-3', 'zoro-santoryu')"></button>
  <a href="/en/instant/zoro-santoryu/" class="instant-link link-secondary">Zoro Santoryu &amp; Ashura</a>
</div>
`;

describe('MyInstantsAudioDiscoveryProvider', () => {
  it('validates only direct www.myinstants.com /media/sounds/*.mp3 URLs', () => {
    expect(
      isMyInstantsAudioUrl('https://www.myinstants.com/media/sounds/zoro-onigiri.mp3'),
    ).toBe(true);
    expect(
      isMyInstantsAudioUrl('https://evil.example/media/sounds/zoro.mp3'),
    ).toBe(false);
    expect(
      isMyInstantsAudioUrl('https://www.myinstants.com/media/sounds/zoro.ogg'),
    ).toBe(false);
    expect(
      isMyInstantsAudioUrl('http://www.myinstants.com/media/sounds/zoro.mp3'),
    ).toBe(false);
  });

  it('builds character+catchphrase, distinctive catchphrase, and full subject queries', () => {
    expect(
      buildMyInstantsQueries({
        subject: 'Roronoa Zoro',
        cue: 'Zoro shouting Santoryu Oni Giri in Japanese anime battle',
      }),
    ).toEqual(['Zoro Santoryu Oni', 'Santoryu Oni', 'Roronoa Zoro']);

    expect(
      buildMyInstantsQueries({
        subject: 'Naruto Uzumaki',
        cue: 'Naruto shouting Rasengan',
      }),
    ).toEqual(['Naruto Rasengan', 'Rasengan', 'Naruto Uzumaki']);

    expect(
      buildMyInstantsQueries({
        subject: 'Sasuke Uchiha',
        cue: 'Sasuke shouting Chidori',
      }),
    ).toEqual(['Sasuke Chidori', 'Chidori', 'Sasuke Uchiha']);
  });

  it('rejects unrelated fuzzy matches and foreign dubs or meme junk', () => {
    const query = { subject: 'Sasuke Uchiha', cue: 'Sasuke shouting Chidori' };
    expect(
      isRelevantMyInstantsFile(
        {
          title: 'Chidori Sound',
          url: 'https://www.myinstants.com/media/sounds/chidori_sound.mp3',
        },
        query,
      ),
    ).toBe(true);
    expect(
      isRelevantMyInstantsFile(
        {
          title: 'naruto sexy',
          url: 'https://www.myinstants.com/media/sounds/naruto-sexy.mp3',
        },
        query,
      ),
    ).toBe(false);
    expect(
      isRelevantMyInstantsFile(
        {
          title: 'Nunca vou ter uma chance chidori',
          url: 'https://www.myinstants.com/media/sounds/nunca-vou-ter-uma-chance-chidori.mp3',
        },
        query,
      ),
    ).toBe(false);
    expect(
      isRelevantMyInstantsFile(
        {
          title: 'Jiraiya golpe frontal',
          url: 'https://www.myinstants.com/media/sounds/jiraiya-golpe-frontal.mp3',
        },
        query,
      ),
    ).toBe(false);
  });

  it('parses instant cards, decodes entities, and filters out ringtone/dub/junk', () => {
    expect(
      parseMyInstantsSearchHtml(SAMPLE_HTML, 6, {
        subject: 'Roronoa Zoro',
        cue: 'Zoro Oni Giri',
      }),
    ).toEqual([
      {
        title: 'Zoro Oni Giri',
        url: 'https://www.myinstants.com/media/sounds/zoro-onigiri.mp3',
        pageUrl: 'https://www.myinstants.com/en/instant/zoro-onigiri/',
        mimetype: 'audio/mpeg',
      },
      {
        title: 'Zoro Santoryu & Ashura',
        url: 'https://www.myinstants.com/media/sounds/zoro-santoryu.mp3',
        pageUrl: 'https://www.myinstants.com/en/instant/zoro-santoryu/',
        mimetype: 'audio/mpeg',
      },
    ]);
  });

  it('combines cue and fallback searches up to the requested limit without duplicates', async () => {
    const fetchImpl = jest
      .fn()
      .mockResolvedValueOnce({ ok: true, text: async () => SAMPLE_HTML })
      .mockResolvedValueOnce({
        ok: true,
        text: async () => `
          <div class="instant">
            <button onclick="play('/media/sounds/zoro-onigiri.mp3', 'l', 's')"></button>
            <a href="/en/instant/zoro-onigiri/" class="instant-link link-secondary">Zoro Oni Giri</a>
          </div>
          <div class="instant">
            <button onclick="play('/media/sounds/zoro-laugh.mp3', 'l2', 's2')"></button>
            <a href="/en/instant/zoro-laugh/" class="instant-link link-secondary">Zoro Laugh</a>
          </div>
        `,
      });
    const provider = new MyInstantsAudioDiscoveryProvider({
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });

    const files = await provider.searchAudio(
      { subject: 'Roronoa Zoro', cue: 'Oni Giri' },
      { limit: 3 },
    );
    expect(files).toHaveLength(3);
    expect(files.map((f) => f.title)).toEqual([
      'Zoro Oni Giri',
      'Zoro Santoryu & Ashura',
      'Zoro Laugh',
    ]);
  });

  it('fetches MP3 bytes only from allowed MyInstants URLs and enforces maxBytes', async () => {
    const payload = Buffer.alloc(512, 0xaa);
    const fetchImpl = jest.fn().mockResolvedValue({
      ok: true,
      headers: new Headers({ 'content-length': String(payload.length) }),
      arrayBuffer: async () => payload,
    });
    const provider = new MyInstantsAudioDiscoveryProvider({
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });

    await expect(
      provider.fetchAudioBytes('https://evil.example/media/sounds/a.mp3'),
    ).rejects.toThrow('AUDIO_SUGGESTION_URL_NOT_ALLOWED');

    await expect(
      provider.fetchAudioBytes(
        'https://www.myinstants.com/media/sounds/zoro-onigiri.mp3',
        { maxBytes: 100 },
      ),
    ).rejects.toThrow('AUDIO_SIZE_INVALID');

    const bytes = await provider.fetchAudioBytes(
      'https://www.myinstants.com/media/sounds/zoro-onigiri.mp3',
    );
    expect(bytes.length).toBe(512);
  });
});
