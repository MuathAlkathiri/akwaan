import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ColourPartService } from '../application/colour-part.service';
import { ColourPartController } from './colour-part.controller';

describe('ColourPartController', () => {
  const layer = jest.fn();
  let app: INestApplication;
  let origin: string;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [ColourPartController],
      providers: [{ provide: ColourPartService, useValue: { layer } }],
    }).compile();
    app = module.createNestApplication();
    await app.listen(0, '127.0.0.1');
    origin = await app.getUrl();
  });
  afterAll(() => app.close());
  beforeEach(() => layer.mockReset());

  const id = 'a'.repeat(24);

  it('serves a layer as a picture the phone may keep', async () => {
    layer.mockResolvedValue(Buffer.from('grey'));
    const res = await fetch(`${origin}/colour-parts/${id}/v1/cover.webp`);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('image/webp');
    expect(res.headers.get('cache-control')).toContain('max-age');
    expect(await res.text()).toBe('grey');
    expect(layer).toHaveBeenCalledWith(id, 'v1', 'cover');
  });

  it('answers 404 for a layer it cannot make, and never looks up a bad address', async () => {
    layer.mockResolvedValue(null);
    const status = async (path: string) =>
      (await fetch(`${origin}/colour-parts/${path}`)).status;
    expect(await status(`${id}/v1/picture.webp`)).toBe(404);
    layer.mockClear();
    expect(await status(`${id}/v1/original.webp`)).toBe(404);
    expect(await status('nope/v1/picture.webp')).toBe(404);
    expect(layer).not.toHaveBeenCalled();
  });
});
