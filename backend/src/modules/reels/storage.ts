// BR-010 / FR-SOC-01 / RULE-01. Private, immutable objects for ephemeral hosts.
import { open, mkdir, stat, rename, rm } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { dirname } from 'node:path';

const chunk = 4 * 1024 * 1024;
type Scope = { organizationId:string; id:string };
async function object(row: Scope, part:string, data?:Buffer) {
  const key=process.env.GP_STORAGE_SECRET;
  const project=process.env.GP_STORAGE_PROJECT;
  if(!key || !project || !/^[a-z0-9]+$/.test(project) || row.organizationId!==process.env.REEL_ORG_ID)
    throw Error('Storage configuration invalid');
  const path=[row.organizationId,row.id,part].map(encodeURIComponent).join('/');
  const response=await fetch('https://'+project+'.supabase.co/storage/v1/object/gp-private/'+path,{
    method:data?'POST':'GET',redirect:'error',signal:AbortSignal.timeout(45000),
    headers:{apikey:key,...(key.startsWith('sb_secret_')?{}:{Authorization:'Bearer '+key}),
      'Content-Type':'application/octet-stream','x-upsert':'true'},
    body:data?new Uint8Array(data):undefined
  });
  if(!response.ok) {await response.body?.cancel();throw Error('Private media storage unavailable');}
  return Buffer.from(await response.arrayBuffer());
}

export async function persist(row:Scope,file:string,name:'source'|'preview'){
  if(!process.env.GP_STORAGE_PROJECT) return;
  const handle=await open(file,'r');
  try {
    const {size}=await handle.stat();
    const buf=Buffer.alloc(chunk);
    for(let offset=0;offset<size;offset+=chunk){
      const length=Math.min(chunk,size-offset);
      if((await handle.read(buf,0,length,offset)).bytesRead!==length) throw Error('Incomplete media');
      await object(row,name+'-'+offset,buf.subarray(0,length));
    }
    await object(row,name+'-size',Buffer.from(String(size)));
  } finally {await handle.close();}
}
export async function restore(row:Scope,file:string,name:'source'|'preview'){
  if(!process.env.GP_STORAGE_PROJECT || await stat(file).catch(()=>null)) return;
  const size=Number((await object(row,name+'-size')).toString());
  if(!Number.isInteger(size)||size<1||size>64*1024*1024) throw Error('Invalid stored size');
  await mkdir(dirname(file),{recursive:true,mode:0o700});
  const temp=file+'.'+randomUUID();
  try {
    const handle=await open(temp,'wx',0o600);
    try {
      for(let offset=0;offset<size;offset+=chunk){
        const data=await object(row,name+'-'+offset);
        if(data.length!==Math.min(chunk,size-offset)) throw Error('Incomplete stored media');
        await handle.writeFile(data);
      }
    } finally {await handle.close();}
    await rename(temp,file);
  } finally {await rm(temp,{force:true});}
}
