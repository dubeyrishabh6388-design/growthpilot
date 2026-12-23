// BR-010/015 FR-SOC-01 RULE-01/04/05. Campaign assets are local and pre-approved.
import { execFile } from 'node:child_process';
import { constants } from 'node:fs';
import { copyFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile);
const stereo = 'aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,asetpts=N/SR/TB';
const scenes = [0, 1, 2, 3, 4, 5];
const graph = [
  ...scenes.map(i => `[${i + 1}:a]${stereo}[line${i}]`),
  scenes.map(i => `[line${i}]`).join('') + 'concat=n=6:v=0:a=1,asplit=2[voice][key]',
  `[7:a]${stereo},apad,atrim=end=26,volume=-11dB,afade=t=in:d=0.045,afade=t=out:st=25:d=1[bed]`,
  '[bed][key]sidechaincompress=threshold=0.055:ratio=1.7:attack=15:release=340:detection=rms[ducked]',
  '[voice][ducked]amix=inputs=2:duration=first:dropout_transition=0,volume=2,' +
    'alimiter=limit=0.82:attack=5:release=80:level=0[mix]',
].join(';');

export async function campaignRender(cwd: string, parts: string[], bed: number): Promise<void> {
  if (!Array.isArray(parts) || parts.length !== scenes.length ||
      scenes.some(i => typeof parts[i] !== 'string' || !/^[a-z]+-[0-5]-[0-9]+$/.test(parts[i]) ||
        Number(parts[i].split('-')[1]) !== i) ||
      !Number.isInteger(bed) || bed < 0 || bed > 3) {
    throw new Error('Invalid campaign selection');
  }
  const dir = resolve(process.env.REEL_CAMPAIGN_DIR || 'reel-campaigns');
  // Use fixed relative paths in the concat list so safe mode works on Windows too.
  for (const i of scenes) {
    await copyFile(join(dir, parts[i] + '.mp4'), join(cwd, i + '.mp4'), constants.COPYFILE_EXCL);
  }
  await writeFile(join(cwd, 'scenes.txt'), scenes.map(i => `file ${i}.mp4\n`).join(''),
    { flag: 'wx', mode: 0o600 });
  const audio = (file: string, format: string) =>
    ['-threads', '1', '-protocol_whitelist', 'file', '-f', format, '-i', join(dir, file)];
  await run(process.env.FFMPEG_PATH || 'ffmpeg', [
    '-nostdin', '-v', 'error', '-xerror', '-n', '-filter_complex_threads', '1',
    '-protocol_whitelist', 'file', '-f', 'concat', '-safe', '1', '-i', 'scenes.txt',
    ...parts.flatMap(part => audio(part + '.wav', 'wav')), ...audio(`bed-${bed}.mp3`, 'mp3'),
    '-filter_complex', graph, '-map', '0:v:0', '-map', '[mix]', '-map_metadata', '-1',
    '-c:v', 'copy', '-c:a', 'aac', '-ar', '48000', '-ac', '2', '-b:a', '160k',
    '-threads', '1', '-t', '26', '-movflags', '+faststart', 'out.mp4',
  ], { cwd, windowsHide: true, timeout: 90000, killSignal: 'SIGKILL', maxBuffer: 65536 });
}
