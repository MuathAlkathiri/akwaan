import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Get,
  Header,
  HttpCode,
  HttpException,
  HttpStatus,
  NotFoundException,
  Param,
  Post,
  Req,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { clientIp } from '../../auth/otp/presentation/otp.controller';
import { BombGame, BombRefusal } from '../application/bomb-game';
import { BombTally } from '../application/bomb-tally';
import { BombLimiter } from '../domain/bomb-limiter';
import { screenBombName } from '../domain/bomb-name';
import {
  AnswerBombDto,
  BombTurnDto,
  BombTurnParamDto,
  CatchBombDto,
  CountBombDto,
  NameBombDto,
  OpenBombDto,
  ThrowBombDto,
} from './bomb.dto';

/** Each kind of request, for one phone in one minute: more than a person does. */
const PER_PHONE = 30;
/**
 * All of them from one address in one minute. Loose on purpose: one mobile
 * network puts thousands of phones behind a few addresses. The address is
 * looked at here, in memory, and nowhere else.
 */
const PER_ADDRESS = 6_000;

@ApiTags('Bomb')
@Controller('bomb')
export class BombController {
  constructor(
    private readonly game: BombGame,
    private readonly tally: BombTally,
    private readonly limiter: BombLimiter,
  ) {}

  @Post('open')
  @HttpCode(200)
  @ApiOperation({ summary: 'The bomb this phone is given, and the board' })
  open(@Body() body: OpenBombDto, @Req() request: Request) {
    this.limit(request, 'open', body.phoneId);
    return this.game.open(body.phoneId, body.token);
  }

  @Post('catch')
  @HttpCode(200)
  @ApiOperation({ summary: '«امسكها»: one question, never its answer' })
  catch(@Body() body: CatchBombDto, @Req() request: Request) {
    this.limit(request, 'catch', body.phoneId);
    return this.orRefuse(this.game.catch(body));
  }

  @Post('swap')
  @HttpCode(200)
  @ApiOperation({ summary: 'A question without a picture, once' })
  swap(@Body() body: BombTurnDto, @Req() request: Request) {
    this.limit(request, 'swap', body.phoneId);
    return this.orRefuse(this.game.swap(body.phoneId, body.turnId));
  }

  @Post('answer')
  @HttpCode(200)
  @ApiOperation({ summary: 'Judged here, by the time it arrived' })
  answer(@Body() body: AnswerBombDto, @Req() request: Request) {
    this.limit(request, 'answer', body.phoneId);
    return this.orRefuse(
      this.game.answer(body.phoneId, body.turnId, body.choice),
    );
  }

  @Post('throw')
  @HttpCode(200)
  @ApiOperation({ summary: 'To the next stranger, or to a friend by a link' })
  throw(@Body() body: ThrowBombDto, @Req() request: Request) {
    this.limit(request, 'throw', body.phoneId);
    const name = body.name?.trim() ? screened(body.name) : undefined;
    return this.orRefuse(
      this.game.throwTo(body.phoneId, body.turnId, body.to, name),
    );
  }

  @Post('name')
  @HttpCode(200)
  @ApiOperation({ summary: '«اعترف» or «أنا رميتها», once' })
  name(@Body() body: NameBombDto, @Req() request: Request) {
    this.limit(request, 'name', body.phoneId);
    return this.orRefuse(
      this.game.name(body.phoneId, body.turnId, screened(body.name)),
    );
  }

  @Post('count')
  @HttpCode(204)
  @ApiOperation({ summary: 'One press on «العب ضد خويك»' })
  count(@Body() body: CountBombDto, @Req() request: Request): void {
    this.limit(request, 'count', body.phoneId);
    this.tally.count(body.event);
  }

  @Get('follow/:turnId')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Where a throw has been since' })
  follow(@Param() { turnId }: BombTurnParamDto, @Req() request: Request) {
    this.limit(request, 'follow', turnId);
    return this.orRefuse(this.game.follow(turnId));
  }

  private limit(request: Request, step: string, phone: string): void {
    if (
      !this.limiter.take(`ip:${clientIp(request)}`, PER_ADDRESS) ||
      !this.limiter.take(`${step}:${phone}`, PER_PHONE)
    ) {
      throw new HttpException(
        'Too many requests.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }

  private async orRefuse<T>(asked: Promise<T>): Promise<T> {
    try {
      return await asked;
    } catch (error) {
      if (!(error instanceof BombRefusal)) throw error;
      if (error.reason === 'missing') throw new NotFoundException();
      throw new ConflictException({
        code: error.reason === 'busy' ? 'BOMB_BUSY' : 'BOMB_NAMED',
        message: error.reason,
      });
    }
  }
}

function screened(typed: string): string {
  const name = screenBombName(typed);
  if (name.ok) return name.name;
  throw new BadRequestException({
    code: name.reason === 'shape' ? 'BOMB_NAME_SHAPE' : 'BOMB_NAME_WORD',
    message: 'This name cannot be shown.',
  });
}
