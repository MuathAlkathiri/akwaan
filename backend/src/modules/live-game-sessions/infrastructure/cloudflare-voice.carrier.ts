import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  CarriedVoice,
  VoiceCarrier,
  VoicePull,
} from '../application/voice-carrier';

const API = 'https://rtc.live.cloudflare.com/v1';
const TIMEOUT_MS = 8_000;

interface Reply {
  sessionId?: string;
  sessionDescription?: { type: string; sdp: string };
  tracks?: {
    sessionId?: string;
    trackName?: string;
    mid?: string;
    errorCode?: string;
  }[];
  errorCode?: string;
}

/**
 * Cloudflare Realtime's SFU. Its key stays here: with it anybody could listen,
 * so neither it nor the app's id is ever sent to a phone or written to a log.
 * https://developers.cloudflare.com/realtime/sfu/api/
 */
@Injectable()
export class CloudflareVoiceCarrier implements VoiceCarrier {
  constructor(private readonly config: ConfigService) {}

  get ready(): boolean {
    return Boolean(this.appId && this.secret);
  }

  async open(): Promise<string> {
    const { sessionId } = await this.call('POST', '/sessions/new');
    if (!sessionId) throw new Error('VOICE_CARRIER_REPLY');
    return sessionId;
  }

  async publish(
    session: string,
    offer: string,
    lines: readonly { mid: string; track: string }[],
  ): Promise<string> {
    const reply = await this.call('POST', `/sessions/${session}/tracks/new`, {
      sessionDescription: { type: 'offer', sdp: offer },
      tracks: lines.map(({ mid, track }) => ({
        location: 'local',
        mid,
        trackName: track,
      })),
    });
    const answer = reply.sessionDescription?.sdp;
    if (!answer || reply.tracks?.some(({ errorCode }) => errorCode)) {
      throw new Error('VOICE_CARRIER_REPLY');
    }
    return answer;
  }

  async pull(
    session: string,
    voices: readonly CarriedVoice[],
  ): Promise<{ offer?: string; pulls: VoicePull[] }> {
    const reply = await this.call('POST', `/sessions/${session}/tracks/new`, {
      tracks: voices.map((voice) => ({
        location: 'remote',
        sessionId: voice.session,
        trackName: voice.track,
      })),
    });
    const offer = reply.sessionDescription?.sdp;
    return {
      ...(offer ? { offer } : {}),
      // A voice that has sent nothing yet is refused alone, not the rest.
      pulls: voices.map((voice) => {
        const found = reply.tracks?.find(
          (track) =>
            track.sessionId === voice.session &&
            track.trackName === voice.track,
        );
        return {
          ...voice,
          ...(offer && found?.mid && !found.errorCode
            ? { mid: found.mid }
            : {}),
        };
      }),
    };
  }

  async answer(session: string, answer: string): Promise<void> {
    await this.call('PUT', `/sessions/${session}/renegotiate`, {
      sessionDescription: { type: 'answer', sdp: answer },
    });
  }

  async close(session: string, mids: readonly string[]): Promise<void> {
    const reply = await this.call('PUT', `/sessions/${session}/tracks/close`, {
      tracks: mids.map((mid) => ({ mid })),
      force: true,
    });
    const open = reply.tracks?.some(
      // `close_track_error`: it is closed already.
      ({ errorCode }) => errorCode && errorCode !== 'close_track_error',
    );
    if (open) throw new Error('VOICE_CARRIER_CLOSE');
  }

  private get appId(): string | undefined {
    return this.config.get<string>('CLOUDFLARE_REALTIME_APP_ID')?.trim();
  }

  private get secret(): string | undefined {
    return this.config.get<string>('CLOUDFLARE_REALTIME_APP_SECRET')?.trim();
  }

  private async call(
    method: 'POST' | 'PUT',
    path: string,
    body?: object,
  ): Promise<Reply> {
    // Another address is for tests alone: a stand-in on this machine.
    const api = this.config.get<string>('CLOUDFLARE_REALTIME_API') || API;
    const response = await fetch(
      `${api}/apps/${encodeURIComponent(this.appId ?? '')}${path}`,
      {
        method,
        headers: {
          Authorization: `Bearer ${this.secret ?? ''}`,
          ...(body ? { 'Content-Type': 'application/json' } : {}),
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      },
    );
    // The reply may repeat an address: only its number is told.
    if (!response.ok) throw new Error(`VOICE_CARRIER_${response.status}`);
    const reply = (await response.json()) as Reply;
    if (reply.errorCode) throw new Error('VOICE_CARRIER_REFUSED');
    return reply;
  }
}
