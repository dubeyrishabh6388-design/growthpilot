// BR-010/015 FR-SOC-01 RULE-01/04/05. Only local, pre-recorded automatic Reel assets.
import { execFile } from 'node:child_process';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile);
const stereo = 'aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,asetpts=N/SR/TB';

// All stems arrive at -16 LUFS. Leave 100 ms before the CTA, then let the
// music rise gently in pauses. Equal-length inputs keep amix gain constant
// even on FFmpeg 4.2, which always divides by the number of active inputs.
const graph = [
  `[0:a]${stereo},atrim=end=9,apad,atrim=end=9.1[tip]`,
  `[1:a]${stereo},atrim=end=2.7,apad,atrim=end=2.9[cta]`,
  '[tip][cta]concat=n=2:v=0:a=1,asplit=2[voice][key]',
  `[2:a]${stereo},apad,atrim=end=12,volume=-11dB,afade=t=in:d=0.045,afade=t=out:st=11.45:d=0.54[bed]`,
  '[bed][key]sidechaincompress=threshold=0.055:ratio=1.7:attack=15:release=340:detection=rms[ducked]',
  '[voice][ducked]amix=inputs=2:duration=first:dropout_transition=0,volume=2,' +
    'alimiter=limit=0.82:attack=5:release=80:level=0[mix]',
].join(';');

export async function soundtrack(cwd: string, voice: number, cta: number, seed: number): Promise<void> {
  if (!Number.isInteger(voice) || voice < 0 || voice >= 54 ||
      !Number.isInteger(cta) || cta < 0 || cta >= 12 || !Number.isSafeInteger(seed))
    throw new Error('Invalid automatic Reel audio selection');
  const dir = resolve(process.env.REEL_AUDIO_DIR || 'reel-audio');
  const stems = [`voice-${voice}.mp3`, `cta-${cta}.mp3`, `bed-${seed >>> 0 & 3}.mp3`];
  await run(process.env.FFMPEG_PATH || 'ffmpeg', [
    '-nostdin', '-v', 'error', '-xerror', '-n', '-filter_complex_threads', '1',
    ...stems.flatMap(name => ['-threads', '1', '-protocol_whitelist', 'file', '-f', 'mp3', '-i', join(dir, name)]),
    '-filter_complex', graph, '-map', '[mix]', '-map_metadata', '-1', '-c:a', 'pcm_s16le',
    '-ar', '48000', '-ac', '2', '-threads', '1', '-t', '12', 'mix.wav',
  ], { cwd, windowsHide: true, timeout: 20000, killSignal: 'SIGKILL', maxBuffer: 65536 });
}
