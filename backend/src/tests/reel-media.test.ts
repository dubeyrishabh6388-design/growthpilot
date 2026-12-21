import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, rm, readFile, truncate } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { prepareMedia } from '../modules/reels/media.js';

test('Reel template and finished media import with FFmpeg', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'media test-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const file = (name: string) => join(dir, name);
  const spec = { mode:'TEMPLATE', kind:'VIDEO', mime:'', hook:"Don't skip: 100%!", message:"Hi, %{n} [a]; '", cta:'Visit us' };
  const probe = (name: string) => JSON.parse(execFileSync(process.env.FFPROBE_PATH || 'ffprobe',
    ['-v','error','-show_streams','-of','json',file(name)], { encoding:'utf8' })).streams;
  const png = (size: string) => execFileSync(process.env.FFMPEG_PATH || 'ffmpeg', ['-v','error','-f','lavfi','-i',
    'color=blue:s=' + size, '-frames:v','1','-c:v','png','-f','image2',file(size)]);
  png('128x128');
  png('480x640');
  const image = { ...spec, mode:'IMPORT', kind:'PHOTO', mime:'image/png' };
  await assert.rejects(prepareMedia(file('128x128'), file('a.jpg'), image), /dimensions/);
  await truncate(file('128x128'), 10 * 1024 ** 2 + 1);
  await assert.rejects(prepareMedia(file('128x128'), file('a.jpg'), image), /size/);
  execFileSync(process.env.FFMPEG_PATH || 'ffmpeg', ['-v','error','-f','lavfi','-i',
    'color=blue:s=480x640:d=1','-c:v','libx264','-f','mp4',file('short')]);
  await assert.rejects(prepareMedia(file('short'), file('short.mp4'),
    { ...spec, mode:'IMPORT', mime:'video/mp4' }), /second video/);
  await assert.rejects(prepareMedia(file('480x640'), file('a.jpg'), { ...image,mime:'image/jpeg' }), /mismatch/);
  await prepareMedia(file('480x640'), file('a.jpg'), image);
  assert.equal((await readFile(file('a.jpg'))).readUInt16BE(), 0xffd8);
  for (const photo of [false,true]) {
    const name = photo ? 'with.mp4' : 'plain.mp4';
    await prepareMedia(photo ? file('a.jpg') : null, file(name), { ...spec,mime:photo ? 'image/jpeg' : '' });
    const streams = probe(name);
    assert.equal(streams.length,1);
    const { width,height,codec_name,duration } = streams[0];
    assert.deepEqual([width,height,codec_name,Number(duration)], [1080,1920,'h264',12]);
  }
  await prepareMedia(file('plain.mp4'), file('copy.mp4'), { ...spec,mode:'IMPORT',mime:'video/mp4' });
  assert.equal(Number(probe('copy.mp4')[0].duration),12);
});
