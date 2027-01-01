import { Injectable } from '@nestjs/common';

@Injectable()
export class BombClock {
  now(): Date {
    return new Date();
  }
}
