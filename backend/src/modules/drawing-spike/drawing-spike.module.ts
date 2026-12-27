import { DynamicModule, Module } from '@nestjs/common';
import { DrawingSpikeGateway } from './drawing-spike.gateway';
import { drawingSpikeKey } from './drawing-spike.switch';

/** SPIKE — throwaway, not for `main`. Off, it provides nothing at all. */
@Module({})
export class DrawingSpikeModule {
  static register(): DynamicModule {
    return {
      module: DrawingSpikeModule,
      providers: drawingSpikeKey() ? [DrawingSpikeGateway] : [],
    };
  }
}
