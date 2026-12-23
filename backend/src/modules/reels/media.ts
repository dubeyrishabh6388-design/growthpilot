import { execFile } from 'node:child_process';
import { copyFile, mkdtemp, open, rm, writeFile, chmod, rename } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { narration } from './creative.js';
import { soundtrack } from './soundtrack.js';
import { campaign } from './campaign.js';
import { campaignRender } from './campaign-render.js';

type Spec = { mode: string; kind: string; hook: string; message: string; cta: string; mime: string; scheduledAt?:Date; caption?:string };
const run = promisify(execFile);
const types = {
  'image/jpeg': ['jpeg_pipe', 'mjpeg', 10],
  'image/png': ['png_pipe', 'png', 10],
  'video/mp4': ['mov', 'h264', 64],
} as const;

async function validate(input: string, mime: string, cwd: string, requireMix=false, seconds=12) {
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
  if(requireMix && !info.streams.some((s:{codec_type:string;codec_name:string;duration:string})=>
    s.codec_type==='audio'&&s.codec_name==='aac'&&Math.abs(Number(s.duration)-seconds)<0.15))
    throw Error('Automatic Reel has no complete audio track');
  const visuals = info.streams.filter((s: { codec_type: string }) => s.codec_type === 'video');
  const v = visuals[0];
  if(requireMix && !(v?.width===1080 && v.height===1920 && Math.abs(Number(v.duration)-seconds)<0.15))
    throw Error('Incomplete automatic video');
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
async function automaticTemplate(cwd: string, spec: Spec, voice=0) {
  let seed = 0;
  for (const ch of spec.hook + spec.message) seed = (Math.imul(seed, 31) + ch.charCodeAt(0)) >>> 0;
  const palettes = [
    ['111216','FF696D','F8F5ED'], ['101F26','85EAC7','F5FFFA'],
    ['161433','C2AAFF','FAF6FF'], ['0A1834','FFBC50','FFF8EA'],
    ['221622','FF98B2','FFFAED'], ['0D2321','D9F976','F3FFF7'],
  ];
  const [ink,accent,paper] = palettes[seed % palettes.length].map(hex => '0x' + hex);
  const layout = Math.floor(seed / palettes.length) % 3;
  const sector=Math.floor(voice/18);
  if(![0,1,2].includes(sector))throw Error('Invalid automatic topic');
  for(const [i,value] of [spec.hook,spec.message,spec.cta].entries()){
    if(!value.trim()||value.includes('\0')||value.length>[48,100,36][i])throw Error('Invalid template text');
  }
  // Rasterize the fixed scene once. FFmpeg loops the decoded YUV frame so the
  // small cloud worker only has to animate the overlays and encode the video.
  const [base,bright,white]=[ink,accent,paper].map(Number);
  const shade=(a:number,b:number,f:number)=>{
    let rgb=0;
    for(const bit of [0,8,16])rgb|=Math.round(((a>>bit)&255)*(1-f)+((b>>bit)&255)*f)<<bit;
    return rgb;
  };
  const image=Buffer.alloc(1080*1920*3);
  for(let y=0;y<1920;y++){
    const rgb=shade(base,bright,0.13*Math.exp(-Math.pow((y-1050)/530,2)));
    image.fill(Buffer.from([rgb>>16,(rgb>>8)&255,rgb&255]),3240*y,3240*(y+1));
  }
  const box=(x:number,y:number,w:number,h:number,r:number,color:number)=>{
    const pixel=Buffer.from([color>>16,(color>>8)&255,color&255]);
    for(let j=0;j<h;j++){
      const dy=Math.max(0,r-j-0.5,j+0.5-h+r);
      const inset=Math.round(r-Math.sqrt(r*r-dy*dy));
      const offset=((y+j)*1080+x)*3;
      image.fill(pixel,offset+3*inset,offset+3*(w-inset));
    }
  };
  const dot=(x:number,y:number,r:number,c:number)=>box(x-r,y-r,r*2,r*2,r,c);
  const tint=shade(white,bright,0.37),dark=shade(base,bright,0.24);
  for(let j=0;j<3;j++)box(86+j*20,240-j*8,12,36+j*8,6,bright);
  box(86,332,812,4,2,shade(base,white,0.27));
  // Browser card with a sector illustration on the left and a working example on the right.
  box(100,880,812,434,44,shade(base,0,0.34));
  box(86,862,812,434,44,white);
  for(let j=0;j<3;j++)dot(138+32*j,914,9,j===0?dark:shade(base,white,0.7));
  box(118,956,748,3,1,shade(base,white,0.86));
  box(118,986,280,278,32,tint);
  dot(258,1124,108,white);
  if(sector===0){
    // Shopping bag with a loop handle and contrasting gusset.
    dot(258,1089,44,base);dot(258,1089,34,white);
    box(195,1097,140,120,15,dark);box(187,1087,140,120,15,bright);
    for(const x of [221,295])dot(x,1103,6,base);
    box(225,1150,64,11,5,base);box(251,1124,11,64,5,base);
  }else if(sector===1){
    box(181,1056,166,156,19,dark);box(174,1047,166,156,19,base);
    box(184,1093,146,100,11,white);
    for(const x of [211,303])box(x-7,1033,14,35,7,bright);
    for(let j=0;j<6;j++)box(201+(j%3)*41,1106+40*Math.floor(j/3),31,31,6,j===4?base:tint);
    dot(257,1162,8,bright);
  }else{
    // Map marker and a short dotted route.
    for(let j=0;j<5;j++)dot(165+18*j,1200,5,dark);
    box(232,1195,52,10,5,base);
    for(let j=0;j<96;j++){
      const r=Math.round(58*(1-j/96));
      if(r)box(258-r,1093+j,r*2,1,0,base);
    }
    dot(258,1093,62,base);dot(258,1093,37,bright);dot(258,1093,16,base);
  }
  box(440,1170,414,80,21,base);
  await writeFile(join(cwd,'art.ppm'),Buffer.concat([Buffer.from('P6\n1080 1920\n255\n'),image]),{mode:0o600});
  const filters=['format=yuv420p','loop=loop=-1:size=1:start=0','setpts=N/(30*TB)'];
  const label=(text:string,x:string|number,y:string|number,size:number,color:string,when='')=>
    filters.push(`drawtext=fontfile=bold.ttf:text='${text}':fontsize=${size}:fontcolor=${color}:x='${x}':y='${y}'${when}`);
  label('Trycorane',164,231,48,paper);
  label(['E-COMMERCE','BOOKING UX','LOCAL SEO'][sector],'898-text_w',248,26,accent);
  label('MOBILE PREVIEW','844-text_w',903,24,ink);
  label(['PRODUCT PAGE','BOOK A SLOT','NEARBY'][sector],440,1008,27,ink);
  const [item,problem]=spec.hook.split(' / ',2);
  await writeFile(join(cwd,'item.txt'),problem?item:'Trycorane',{mode:0o600});
  const width=(row:string)=>Array.from(row).reduce((sum,ch)=>
    sum+(/[MW@%]|[^\x20-\x7e]/.test(ch)?1.15:/[ilj.,'! ]/.test(ch)?0.42:/[a-z0-9]/.test(ch)?0.72:0.88),0);
  const itemSize=Math.min(49,Math.floor(414/width(problem?item:'Trycorane')));
  filters.push(`drawtext=fontfile=bold.ttf:textfile=item.txt:expansion=none:fontsize=${itemSize}:fontcolor=${ink}:x=440:y=1103-text_h/2`);
  // The button on the example page changes as the narrator offers the fix.
  // Each group follows the 18 recorded tips for its sector.
  const example=[
    'Size guide','Check PIN','Delivery fee','Return rules','Similar items','Browse all',
    'Adjust quantity','Undo removal','Guest checkout','Add coupon','Key features','Image details',
    'Compare','Filter results','Check payment','View order','Photo reviews','Saved items',
    'View duration','Next opening','Add to calendar','Check date','Compare plans','Reschedule',
    'View charges','Select a date','Time zone','Check slot','Available slots','Directions',
    'Cancel policy','View summary','Open dates','Set reminder','Join waitlist','Edit booking',
    'Find store','Verify address','Open hours','Directions','Find nearby','Our branches',
    'Call now','Read FAQs','Store photos','Walking route','See details','Local page',
    'WhatsApp','Write a review','See photos','Open website','Our business','Inspect URL'
  ][voice];
  const change=":enable='gte(t,2.5)'";
  filters.push(`drawbox=x=456:y=1180:w=382:h=60:color=${accent}@0.28:t=fill:enable='between(t,2.42,2.65)'`);
  label(['View details','Book now','Find us'][sector],471,'1210-text_h/2',34,paper,":enable='lt(t,2.5)'");
  label(example,'471+24*max(0,1-(t-2.5)*4)','1210-text_h/2',Math.min(34,Math.floor(300/width(example))),accent,change);
  label('>','785+8*sin(5*t)','1210-text_h/2',40,accent);
  const sentences=spec.message.split(/(?<=\.)\s+/);
  const beats:[number,number,string,string][]=[
    [0,2.5,'QUICK CHECK',problem||spec.hook],
    [2.5,sentences.length>1?5.75:9,'TRY THIS',sentences[0]],
    ...(sentences.length>1?[[5.75,9,'CHECK IT',sentences.slice(1).join(' ')] as [number,number,string,string]]:[]),
    [9,12,'NEXT STEP',spec.cta]
  ];
  for(const [i,[start,end,title,value]] of beats.entries()){
    const when=`:enable='gte(t,${start})*lt(t,${end})'`;
    label(title,86,393,32,accent,when);
    label(`0${i+1} / 0${beats.length}`,'898-text_w',393,30,paper,when);
    const wrapped=lines(value,value.length<=32?15:21).split('\n');
    const x=layout===2?128:86;
    const size=Math.floor(Math.min(105,(895-x)/Math.max(...wrapped.map(width)),336/(wrapped.length*1.21)));
    const step=Math.round(size*1.21);
    for(const [j,row] of wrapped.entries()){
      const file=`auto-${i}-${j}.txt`;
      await writeFile(join(cwd,file),row,{mode:0o600});
      const y=637+Math.round((j-(wrapped.length-1)/2)*step);
      const motion=`max(0,1-(t-${start}-${j*0.035})*3.5)`;
      const left=layout===1?'492-text_w/2':String(x);
      const color=start===9||(!i&&j===wrapped.length-1)?accent:paper;
      filters.push(`drawtext=fontfile=bold.ttf:textfile=${file}:expansion=none:fontsize=${size}:fontcolor=${color}`+
        `:x='${left}':y='${y}-text_h/2+24*${motion}'${when}`);
    }
  }
  if(layout===2)filters.push(`drawbox=x=86:y=486:w=9:h=301:color=${accent}:t=fill`);
  filters.push(`drawbox=x=86:y=1390:w=812:h=6:color=${paper}@0.30:t=fill`);
  label('+','86+780*t/12','1393-text_h/2',40,accent);
  label('@trycorane',86,1452,38,paper);
  return ['-f','image2','-framerate','30','-i','art.ppm','-i','mix.wav','-map','0:v:0','-map','1:a:0',
    '-vf',filters.join(','),'-c:a','aac','-ar','48000','-ac','2','-b:a','160k','-t','12'];
}

async function template(cwd: string, spec: Spec, photo: boolean) {
  await copyFile(process.platform === 'win32' ? 'C:/Windows/Fonts/arialbd.ttf'
    : process.env.REEL_FONT || '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', join(cwd, 'bold.ttf'));
  if (spec.mode === 'AUTO') {
    const {voice,outro,seed}=narration(spec.hook,spec.cta);
    await soundtrack(cwd,voice,outro,seed);
    return automaticTemplate(cwd,spec,voice);
  }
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
    if (spec.mode==='AUTO' && spec.scheduledAt) {
      const {copy,parts,bed}=campaign(spec.scheduledAt.getTime()/1800000);
      if (copy.hook!==spec.hook || copy.message!==spec.message || copy.cta!==spec.cta ||
          copy.caption!==spec.caption) throw Error('Campaign revision mismatch');
      await campaignRender(cwd,parts,bed);
      const result=join(cwd,'out.mp4');
      await chmod(result,0o600);
      await validate(result,'video/mp4',cwd,true,26);
      await rename(result,output);
      return;
    }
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
    await validate(result, video ? 'video/mp4' : 'image/jpeg', cwd, spec.mode==='AUTO');
    await rename(result, output);
  } finally {
    await rm(cwd, { recursive: true, force: true });
  }
}

