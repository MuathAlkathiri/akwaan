import { spawn } from 'child_process';
import { EventEmitter } from 'events';
import { PassThrough } from 'stream';
import { AudioTrimmerService } from './audio-trimmer.service';

jest.mock('child_process', () => ({ spawn: jest.fn(), spawnSync: jest.fn() }));

/** An ffmpeg that writes one byte, hears a loud clip and exits cleanly. */
function fakeFfmpeg() {
  const child = Object.assign(new EventEmitter(), {
    stdin: new PassThrough(),
    stdout: new PassThrough(),
    stderr: new PassThrough(),
    kill: jest.fn(),
  });
  setImmediate(() => {
    child.stdout.write(Buffer.from([0xff]));
    child.stderr.write('max_volume: -3.0 dB\n');
    setImmediate(() => child.emit('close', 0));
  });
  return child;
}

describe('AudioTrimmerService ffmpeg arguments', () => {
  it('cuts the window inside the filter, before the fades', async () => {
    jest.mocked(spawn).mockImplementation(() => fakeFfmpeg() as never);
    await new AudioTrimmerService().cutMp3(Buffer.from('x'), {
      startSeconds: 67,
      durationSeconds: 15,
    });
    const args = jest.mocked(spawn).mock.calls[0][1] as string[];
    // `-ss` after the input leaves the filters on the source's clock.
    expect(args).not.toContain('-ss');
    expect(args[args.indexOf('-af') + 1]).toBe(
      'atrim=start=67.00:duration=15.00,asetpts=PTS-STARTPTS,' +
        'afade=t=in:d=0.08,afade=t=out:st=14.85:d=0.15',
    );
    expect(args.indexOf('-i')).toBeLessThan(args.indexOf('-af'));
  });
});
