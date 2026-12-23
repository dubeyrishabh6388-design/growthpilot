import { execFile } from 'node:child_process';
import { copyFile, mkdtemp, open, rm, writeFile, chmod, rename } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { promisify } from 'node:util';

type Spec = { mode: string; kind: string; hook: string; message: string; cta: string; mime: string };
const run = promisify(execFile);
const types = {
  'image/jpeg': ['jpeg_pipe', 'mjpeg', 10],
  'image/png': ['png_pipe', 'png', 10],
  'video/mp4': ['mov', 'h264', 64],
} as const;

async function validate(input: string, mime: string, cwd: string) {
  if (!Object.hasOwn(types, mime)) throw new Error('Unsupported media type');
  const [format, codec, limit] = types[mime as keyof typeof types];
  const file = await open(input, 'r');
  try {
    const stat = await file.stat();
    if (!stat.isFile() || stat.size > limit * 1024 ** 2 || stat.size < 12)
      throw new Error('Invalid media size');
    const header = Buffer.alloc(12);
    await file.read(header, 0, 12, 0);
    const detected = header.subarray(0, 8).toString('hex') === '89504e470d0a1a0a' ? 'image/png'
      : header.subarray(0, 3).toString('hex') === 'ffd8ff' ? 'image/jpeg'
      : header.toString('latin1', 4, 8) === 'ftyp' ? 'video/mp4' : '';
    if (detected !== mime) throw new Error('Media type mismatch');
  } finally {
    await file.close();
  }

  // Force a single demuxer. Never let an uploaded playlist select protocols or other files.
  const args = ['-max_alloc', '134217728', '-protocol_whitelist', 'file', '-f', format, '-i', input];
  const { stdout } = await run(process.env.FFPROBE_PATH || 'ffprobe', [
    '-v', 'error', '-show_entries', 'stream=codec_type,codec_name,width,height,duration:format=duration:format_tags=major_brand',
    '-of', 'json', ...args,
  ], { cwd, windowsHide: true, timeout: 10000, killSignal: 'SIGKILL', maxBuffer: 65536 });
  const info = JSON.parse(stdout);
  const visuals = info.streams.filter((s: { codec_type: string }) => s.codec_type === 'video');
  const v = visuals[0];
  if (visuals.length !== 1 || v.codec_name !== codec) throw new Error('Expected JPEG, PNG or H.264 MP4');
  if (!(v.width >= 320 && v.height >= 320 && v.width <= 8192 && v.height <= 8192 &&
        v.width * v.height <= (format === 'mov' ? 8847360 : 24000000)))
    throw new Error('Invalid media dimensions');
  if (format === 'mov') {
    if (!/^(isom|iso[2-9]|mp4[12]|avc1|M4V |dash)$/.test(info.format.tags?.major_brand))
      throw new Error('Expected an MP4 container');
    for (const duration of [v.duration, info.format.duration]) {
      if (!(Number(duration) >= 3 && Number(duration) <= 90)) throw new Error('Expected a 3–90 second video');
    }
  }
  return args;
}

function lines(value: string, limit: number) {
  const rows = [''];
  for (const word of value.trim().split(/\s+/u)) {
    let remaining = Array.from(word);
    if (rows.at(-1) && rows.at(-1)!.length + remaining.length + 1 > limit) rows.push('');
    while (remaining.length > limit) {
      rows[rows.length - 1] = remaining.splice(0, limit).join('');
      rows.push('');
    }
    rows[rows.length - 1] += (rows.at(-1) ? ' ' : '') + remaining.join('');
  }
  return rows.join('\n');
}

// BR-010 / FR-SOC-01 / RULE-01,04,05. Keep repeat renders of an automatic slot identical.
async function automaticTemplate(cwd: string, spec: Spec) {
  let seed = 0;
  for (const ch of spec.hook + spec.message) seed = (Math.imul(seed, 31) + ch.charCodeAt(0)) >>> 0;
  const palettes = [
    ['111216','FF696D','F8F5ED'], ['101F26','85EAC7','F5FFFA'],
    ['161433','C2AAFF','FAF6FF'], ['0A1834','FFBC50','FFF8EA'],
    ['221622','FF98B2','FFFAED'], ['0D2321','D9F976','F3FFF7'],
  ];
  const [ink,accent,paper] = palettes[seed % palettes.length].map(hex => '0x' + hex);
  const layout = Math.floor(seed / palettes.length) % 3;
  const filters:string[] = [];
  const bar = (x:number,y:number,w:number,h:number,color:string,when='') =>
    filters.push(`drawbox=x=${x}:y=${y}:w=${w}:h=${h}:color=${color}:t=fill${when}`);
  const label = (text:string,x:number|string,y:number,size:number,color:string,when='') =>
    filters.push(`drawtext=fontfile=bold.ttf:text='${text}':fontsize=${size}:fontcolor=${color}:x='${x}':y=${y}${when}`);
  for(let j=0;j<3;j++) bar(86+j*20,240-j*8,12,36+j*8,accent);
  label('Trycorane',164,231,48,paper);
  label('DIGITAL TIPS','898-text_w',248,25,accent);
  bar(86,335,812,3,paper+'@0.35');
  if(layout===1) bar(68,490,852,820,paper);
  if(layout===2) bar(82,630,10,565,accent);
  const startTimes=[0,3.4,8.8,12];
  for(const [i,value] of [spec.hook,spec.message,spec.cta].entries()){
    if(!value.trim() || value.includes('\0') || value.length>[48,100,36][i]) throw Error('Invalid template text');
    const start=startTimes[i],end=startTimes[i+1];
    const when=`:enable='gte(t,${start})*lt(t,${end})'`;
    const raised=layout===1;
    const x=raised?116:layout===2?128:86;
    const color=raised?ink:i===2?accent:paper;
    const badge=['QUICK CHECK','TRY THIS','NEXT STEP'][i];
    bar(86,398,77,54,accent,when);
    label('0'+(i+1),101,410,31,ink,when);
    label(badge,188,410,30,paper,when);
    label('0'+(i+1)+' / 03','898-text_w',410,30,paper,when);
    const wrapped=lines(value,[14,21,14][i]).split('\n');
    // Conservative em widths for Arial / DejaVu Bold. Keep text out of the right interaction rail.
    const widest=Math.max(...wrapped.map(row=>Array.from(row).reduce((sum,ch)=>
      sum+(/[MW@%]|[^\x20-\x7e]/.test(ch)?1.15:/[ilj.,'! ]/.test(ch)?0.42:/[a-z0-9]/.test(ch)?0.72:0.88),0)));
    const size=Math.floor(Math.min([108,74,96][i],(894-x)/widest,580/(wrapped.length*1.25)));
    const step=Math.round(size*1.25);
    for(const [j,row] of wrapped.entries()){
      const file=`auto-${i}-${j}.txt`;
      await writeFile(join(cwd,file),row,{mode:0o600});
      const y=900+Math.round((j-(wrapped.length-1)/2)*step);
      const motion=`max(0,1-(t-${start}-${j*0.035})*3.5)`;
      const left=layout===1?'494-text_w/2':String(x);
      filters.push(`drawtext=fontfile=bold.ttf:textfile=${file}:expansion=none:fontsize=${size}:fontcolor=${color}`+
        `:x='${left}':y='${y}-text_h/2+26*${motion}'${when}`);
    }
    bar(86+276*i,1390,260,10,accent,when);
  }
  for(let i=0;i<3;i++) bar(86+276*i,1390,260,10,paper+'@0.20');
  label('@trycorane',86,1452,38,paper);
  // A moving playhead below the three chapter markers.
  label('+','86+780*t/12',1333,42,accent);
  return ['-f','lavfi','-i','color=c='+ink+':s=1080x1920:r=30:d=12','-vf',filters.join(','),'-an','-t','12'];
}

async function template(cwd: string, spec: Spec, photo: boolean) {
  await copyFile(process.platform === 'win32' ? 'C:/Windows/Fonts/arialbd.ttf'
    : process.env.REEL_FONT || '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', join(cwd, 'bold.ttf'));
  if (spec.mode === 'AUTO') return automaticTemplate(cwd,spec);
  const cream = '0xF8F5ED', coral = '0xFF696D', ink = '0x111216';
  const filters = [
    ...(photo ? ['crop=min(iw\\,ih*9/16):min(ih\\,iw*16/9),scale=1080:1920,setsar=1,loop=loop=-1:size=1:start=0,setpts=N/(30*TB)',
      'drawbox=x=0:y=0:w=iw:h=ih:color=black@0.60:t=fill'] : []),
    'drawbox=x=90:y=285:w=84:h=14:color=' + coral + ':t=fill',
    'drawtext=fontfile=bold.ttf:text=TRYCORANE:fontsize=48:fontcolor=' + cream + ':x=90:y=200',
    'drawtext=fontfile=bold.ttf:text=@trycorane:fontsize=42:fontcolor=' + cream + ':x=90:y=1520',
  ];
  for (const [i, value] of [spec.hook, spec.message, spec.cta].entries()) {
    if (!value.trim() || value.includes('\0') || value.length > [48,100,36][i]) throw new Error('Invalid template text');
    const wrapped = lines(value, [12,17,12][i]);
    await writeFile(join(cwd, i + '.txt'), wrapped, { mode: 0o600 });
    const size = Math.min([94,66,94][i], Math.floor(850 / Math.max(...wrapped.split('\n').map(row =>
      Array.from(row).reduce((n, c) => n + (/[MW@%]|[^\x20-\x7E]/.test(c) ? 1.12 : 0.84), 0)))));
    const start = i * 4;
    const when = "enable='gte(t," + start + ")*lt(t," + (start + 4) + ")'";
    filters.push('drawbox=x=90:y=1450:w=' + ((i + 1) * 280) + ':h=8:color=' + coral + ':t=fill:' + when,
      'drawtext=fontfile=bold.ttf:textfile=' + i + '.txt:expansion=none:line_spacing=16:fontsize=' + size +
      ':fontcolor=' + (i === 2 ? coral : cream) + ":x=90:y='900-text_h/2+40*max(0,1-(t-" + start + ")*3)':" + when);
  }
  return [...(photo ? [] : ['-f','lavfi','-i','color=c=' + ink + ':s=1080x1920:r=30:d=12']),
    '-vf', filters.join(','), '-an', '-t', '12'];
}

export async function prepareMedia(input: string | null, output: string, spec: Spec): Promise<void> {
  const render = spec.mode === 'TEMPLATE' || spec.mode === 'AUTO', video = spec.kind === 'VIDEO';
  if (spec.mode === 'AUTO' && (input !== null || spec.mime)) throw new Error('Invalid automatic media');
  if ((render ? !video || spec.mime === 'video/mp4' : spec.mode !== 'IMPORT' || !input || video !== (spec.mime === 'video/mp4'))
      || (!input && spec.mime) || (!video && spec.kind !== 'PHOTO')) throw new Error('Invalid media specification');
  const cwd = await mkdtemp(join(dirname(resolve(output)), '.render-'));
  try {
    await chmod(cwd, 0o700);
    const source = input ? await validate(resolve(input), spec.mime, cwd) : [];
    const target = video ? 'result.mp4' : 'result.jpg';
    const filters = render ? await template(cwd, spec, !!input)
      : video ? ['-map','0:v:0','-map','0:a:0?', '-c:a','aac','-ac','2','-t','90',
        '-vf','scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2:color=0x111216,setsar=1,fps=30']
      : ['-frames:v','1','-q:v','2','-vf','scale=min(1920\\,iw):min(1920\\,ih):force_original_aspect_ratio=decrease'];
    const encoding = video ? ['-c:v','libx264','-preset','veryfast','-crf','20','-pix_fmt','yuv420p','-movflags','+faststart'] : [];
    await run(process.env.FFMPEG_PATH || 'ffmpeg', [
      '-nostdin','-v','error','-xerror','-filter_threads','2','-threads','2',
      ...(render && input ? ['-framerate','30'] : []), ...source, ...filters,
      '-map_metadata','-1','-map_chapters','-1', ...encoding,'-threads','2',target,
    ], { cwd, windowsHide: true, timeout: 120000, killSignal: 'SIGKILL', maxBuffer: 65536 });
    const result = join(cwd, target);
    await chmod(result, 0o600);
    await validate(result, video ? 'video/mp4' : 'image/jpeg', cwd);
    await rename(result, output);
  } finally {
    await rm(cwd, { recursive: true, force: true });
  }
}

