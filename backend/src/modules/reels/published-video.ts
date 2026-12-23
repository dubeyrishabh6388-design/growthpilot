// BR-010 FR-SOC-01 RULE-01/04/05. Read only the provider copy of an automatic Reel.
import type { Reel } from '@prisma/client';
import type { InstagramKeys } from './instagram.js';

export async function publishedVideo(row:Pick<Reel,'providerMediaId'|'permalink'|'target'>,keys:InstagramKeys){
  const version=process.env.REEL_GRAPH_VERSION || 'v25.0';
  const id=row.providerMediaId;
  if(process.env.REEL_LIVE!=='true'||!/^v\d+\.\d+$/.test(version)||!id||!/^\d+$/.test(id)||
    !row.permalink||row.target!==keys.accountId) throw Error('Unavailable');
  const signal=AbortSignal.timeout(20000);
  const result=await fetch('https://graph.facebook.com/'+version+'/'+id+
    '?fields=id,username,media_type,permalink,media_url',{
    signal,redirect:'error',headers:{Authorization:'Bearer '+keys.token}
  });
  if(!result.ok){await result.body?.cancel();throw Error('Graph unavailable');}
  const data=await result.json();
  if(data.id!==id||data.username!=='trycorane'||data.media_type!=='VIDEO'||
     data.permalink!==row.permalink) throw Error('Media mismatch');
  const url=new URL(data.media_url);
  if(url.protocol!=='https:'||url.port||url.username||url.password||
    !/\.(cdninstagram\.com|fbcdn\.net)$/.test(url.hostname)) throw Error('Unexpected CDN');
  // Never forward the bearer token or expose the signed CDN link.
  const video=await fetch(url,{signal,redirect:'error'});
  const limit=12*1024*1024;
  if(video.status!==200||!video.body||Number(video.headers.get('content-length'))>limit){
    await video.body?.cancel();throw Error('Unavailable');
  }
  const reader=video.body.getReader();
  const parts:Uint8Array[]=[];
  let size=0;
  for(;;){
    const {done,value}=await reader.read();
    if(done) break;
    size+=value.length;
    if(size>limit){await reader.cancel();throw Error('Size limit');}
    parts.push(value);
  }
  const bytes=Buffer.concat(parts);
  if(bytes.toString('latin1',4,8)!=='ftyp') throw Error('Invalid MP4');
  return bytes;
}
