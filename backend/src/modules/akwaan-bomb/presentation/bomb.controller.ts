import {
  BadRequestException,
  Body,
  Controller,
  createParamDecorator,
  ExecutionContext,
  Get,
  Header,
  HttpCode,
  HttpException,
  HttpStatus,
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
  BombThrowParamDto,
  BombTurnParamDto,
  CatchBombDto,
  CountBombDto,
  HeldBombDto,
  NameBombDto,
  OfferBombDto,
  SeenNewsDto,
  SkipBombDto,
  ThrowBombDto,
} from './bomb.dto';

/** Each kind of request, for one phone in one minute: more than a person does. */
const PER_PHONE = 30;
/**
 * All of them from one address in one minute. Loose on purpose: one mobile
 * network puts thousands of phones behind a few addresses. The address is
 * looked at here, in memory, and nowhere else.
 */
const PER_ADDRESS = 12_000;

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** The random id this phone made for itself. */
const Phone = createParamDecorator((_: unknown, context: ExecutionContext) => {
  const id = context.switchToHttp().getRequest<Request>().headers[
    'x-bomb-phone'
  ];
  if (typeof id !== 'string' || !UUID.test(id))
    throw new BadRequestException('The phone has no id.');
  return id;
});

@ApiTags('Bomb')
@Controller('bomb')
export class BombController {
  constructor(
    private readonly game: BombGame,
    private readonly tally: BombTally,
    private readonly limiter: BombLimiter,
  ) {}

  @Get('board')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'What everybody sees: the day and its regions' })
  board(@Phone() phone: string, @Req() request: Request) {
    this.limit(request, 'board', phone);
    return this.game.board();
  }

  @Get('me')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Where this phone stands' })
  me(@Phone() phone: string, @Req() request: Request) {
    return this.ask(request, 'me', phone, () => this.game.me(phone));
  }

  @Post('offers')
  @HttpCode(200)
  @ApiOperation({ summary: 'The bomb this phone is given' })
  offer(
    @Phone() phone: string,
    @Body() { link }: OfferBombDto,
    @Req() request: Request,
  ) {
    return this.ask(request, 'offer', phone, () =>
      this.game.offer(phone, link),
    );
  }

  @Post('turns')
  @HttpCode(200)
  @ApiOperation({ summary: '«امسكها»: one question, never its answer' })
  catch(
    @Phone() phone: string,
    @Body() { offerId, region }: CatchBombDto,
    @Req() request: Request,
  ) {
    return this.ask(request, 'catch', phone, () =>
      this.game.catch(phone, offerId, region),
    );
  }

  @Post('turns/:turnId/swap')
  @HttpCode(200)
  @ApiOperation({ summary: 'A question without a picture: once' })
  swap(
    @Phone() phone: string,
    @Param() { turnId }: BombTurnParamDto,
    @Body() { skipsLeft }: HeldBombDto,
    @Req() request: Request,
  ) {
    return this.ask(request, 'swap', phone, () =>
      this.game.swap(phone, turnId, skipsLeft),
    );
  }

  @Post('turns/:turnId/skip')
  @HttpCode(200)
  @ApiOperation({ summary: '«تخطي»: another question, twice for each bomb' })
  skip(
    @Phone() phone: string,
    @Param() { turnId }: BombTurnParamDto,
    @Body() { skipsLeft }: SkipBombDto,
    @Req() request: Request,
  ) {
    return this.ask(request, 'skip', phone, () =>
      this.game.skip(phone, turnId, skipsLeft),
    );
  }

  @Post('turns/:turnId/start')
  @HttpCode(200)
  @ApiOperation({ summary: 'It has loaded: the seconds run from here' })
  start(
    @Phone() phone: string,
    @Param() { turnId }: BombTurnParamDto,
    @Body() { skipsLeft }: HeldBombDto,
    @Req() request: Request,
  ) {
    return this.ask(request, 'start', phone, () =>
      this.game.start(phone, turnId, skipsLeft),
    );
  }

  @Post('turns/:turnId/answer')
  @HttpCode(200)
  @ApiOperation({ summary: 'Judged here, by the time it arrived' })
  answer(
    @Phone() phone: string,
    @Param() { turnId }: BombTurnParamDto,
    @Body() { optionId, skipsLeft }: AnswerBombDto,
    @Req() request: Request,
  ) {
    return this.ask(request, 'answer', phone, () =>
      this.game.answer(phone, turnId, optionId, skipsLeft),
    );
  }

  @Post('turns/:turnId/throw')
  @HttpCode(200)
  @ApiOperation({ summary: 'To the next stranger, or to a friend by a link' })
  throw(
    @Phone() phone: string,
    @Param() { turnId }: BombTurnParamDto,
    @Body() { to, name }: ThrowBombDto,
    @Req() request: Request,
  ) {
    return this.ask(request, 'throw', phone, () =>
      this.game.throwTo(
        phone,
        turnId,
        to === 'friend' ? { to, name: screened(name!) } : { to },
      ),
    );
  }

  @Post('turns/:turnId/name')
  @HttpCode(200)
  @ApiOperation({ summary: '«اعترف», once' })
  confess(
    @Phone() phone: string,
    @Param() { turnId }: BombTurnParamDto,
    @Body() { name }: NameBombDto,
    @Req() request: Request,
  ) {
    return this.ask(request, 'name', phone, () =>
      this.game.name(phone, turnId, 'lost', screened(name)),
    );
  }

  @Get('throws/:throwId')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Where a throw has been since, for its thrower' })
  thrown(
    @Phone() phone: string,
    @Param() { throwId }: BombThrowParamDto,
    @Req() request: Request,
  ) {
    return this.ask(request, 'follow', phone, () =>
      this.game.follow(phone, throwId),
    );
  }

  @Post('throws/:throwId/name')
  @HttpCode(200)
  @ApiOperation({ summary: '«أنا رميتها», once' })
  sign(
    @Phone() phone: string,
    @Param() { throwId }: BombThrowParamDto,
    @Body() { name }: NameBombDto,
    @Req() request: Request,
  ) {
    return this.ask(request, 'name', phone, () =>
      this.game.name(phone, throwId, 'threw', screened(name)),
    );
  }

  @Post('news/seen')
  @HttpCode(204)
  @ApiOperation({ summary: 'These throws were told to their thrower' })
  async seen(
    @Phone() phone: string,
    @Body() { throwIds }: SeenNewsDto,
    @Req() request: Request,
  ): Promise<void> {
    this.limit(request, 'seen', phone);
    await this.game.seen(phone, throwIds);
  }

  @Post('counts')
  @HttpCode(204)
  @ApiOperation({ summary: 'What only the page can see' })
  count(
    @Phone() phone: string,
    @Body() { event }: CountBombDto,
    @Req() request: Request,
  ): void {
    this.limit(request, 'count', phone);
    this.tally.count(event);
  }

  private limit(request: Request, step: string, phone: string): void {
    if (
      !this.limiter.take(`ip:${clientIp(request)}`, PER_ADDRESS) ||
      !this.limiter.take(`${step}:${phone}`, PER_PHONE)
    )
      throw refusal(new BombRefusal('BOMB_BUSY'));
  }

  private async ask<T>(
    request: Request,
    step: string,
    phone: string,
    work: () => Promise<T>,
  ): Promise<T> {
    this.limit(request, step, phone);
    try {
      return await work();
    } catch (error) {
      throw error instanceof BombRefusal ? refusal(error) : error;
    }
  }
}

function refusal({ code }: BombRefusal): HttpException {
  return new HttpException(
    { code, message: code },
    code === 'BOMB_BUSY'
      ? HttpStatus.TOO_MANY_REQUESTS
      : code === 'BOMB_NAME_REFUSED'
        ? HttpStatus.BAD_REQUEST
        : HttpStatus.CONFLICT,
  );
}

function screened(typed: string): string {
  const name = screenBombName(typed);
  if (!name.ok) throw new BombRefusal('BOMB_NAME_REFUSED');
  return name.name;
}
