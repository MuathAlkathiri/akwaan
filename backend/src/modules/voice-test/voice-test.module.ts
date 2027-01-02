import { Module } from '@nestjs/common';
import { VoiceTestGateway } from './voice-test.gateway';

@Module({ providers: [VoiceTestGateway] })
export class VoiceTestModule {}
