import { Controller, Get, NotFoundException, Param, Res } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { Response } from 'express';
import { ColourPartService } from '../application/colour-part.service';
import { COLOUR_PART_LAYERS } from '../domain/colour-part';

/**
 * Pictures for an `<img>`, so no credential travels with the request. Nothing
 * here is secret: both layers are grey.
 */
@ApiExcludeController()
@Controller('colour-parts')
export class ColourPartController {
  constructor(private readonly parts: ColourPartService) {}

  @Get(':itemId/:version/:file')
  async layer(
    @Param('itemId') itemId: string,
    @Param('version') version: string,
    @Param('file') file: string,
    @Res() res: Response,
  ): Promise<void> {
    const layer = COLOUR_PART_LAYERS.find((name) => `${name}.webp` === file);
    const bytes =
      layer && /^[0-9a-f]{24}$/.test(itemId)
        ? await this.parts.layer(itemId, version, layer)
        : null;
    if (!bytes) throw new NotFoundException('Colour part not found');
    res.setHeader('Content-Type', 'image/webp');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.send(bytes);
  }
}
