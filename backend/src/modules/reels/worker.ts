// PostgreSQL is the durable schedule. BullMQ ticks only wake the two bounded consumers.
// No delayed job payload can authorize a publish (BR-010/015, RULE-04/05).
import { Queue, Worker } from 'bullmq';
import { access, mkdir, rm } from 'node:fs/promises';
import { authorized, plan } from './automation.js';
import { testInstagram } from './connection.js';
import type { Prisma, Reel } from '@prisma/client';
import { prisma } from '../../config/database.js';
import { createWorkerConnection } from '../../config/redis.js';
import { prepareMedia } from './media.js';
import { persist, restore } from './storage.js';
import { deliveryKeys } from './instagram.js';
import { metaFor, Provider } from './meta.js';
import { canSign, directory, fetchUrl, live, media, role, source } from './policy.js';

async function move(row:Reel,status:string,data:Prisma.ReelUpdateManyMutationInput={}) {
  const {organizationId,id,revision,deliveryKey,updatedAt,approvedRevision}=row;
  const [next]=await prisma.reel.updateManyAndReturn({
    where:{organizationId,id,status:row.status,revision,deliveryKey,updatedAt,approvedRevision},
    data:{...data,status}
  });
  return next;
}
const review=(r:Reel,error:string)=>move(r,'NEEDS_REVIEW',{error});
export async function render(row:Reel) {
  const claimed=await move(row,'PROCESSING');
  if(!claimed) return;
  try {
    await mkdir(directory(),{recursive:true,mode:0o700});
    if(row.mime) await restore(row,source(row.id),'source');
    await prepareMedia(row.mime?source(row.id):null,media(row),row);
    if(row.mode==='AUTO'){
      if(!await authorized(claimed))return review(claimed,'Automation authorization changed.');
      await move(claimed,'QUEUED');
      return;
    }
    await persist(row,media(row),'preview');
    await move(claimed,'READY');
  } catch {
    await move(claimed,'FAILED',{error:'Could not process media. Check format, dimensions, duration and FFmpeg configuration.'});
  }
}

async function reconcile(row:Reel,provider:Provider) {
  let state='UNKNOWN';
  try {state=await provider.status(row.containerId!);} catch {}
  return review(row,state==='PUBLISHED'?'Instagram reports published. Verify the media ID and link manually.':
    'Publish outcome uncertain. Check the original container before taking action.');
}

export async function deliver(snapshot:Reel,provider?:Provider) {
  const {organizationId,id,deliveryKey,revision}=snapshot;
  const r=await prisma.reel.findFirst({where:{organizationId,id,deliveryKey,revision,approvedRevision:revision}});
  if(!r || organizationId!==process.env.REEL_ORG_ID || r.scheduledAt.getTime()>Date.now()) return;
  if(!['QUEUED','CREATING','WAITING','PUBLISHING','CONFIRMING'].includes(r.status)) return;
  if(!r.approvedBy || !canSign(r,r.approvedBy,await role(organizationId,r.approvedBy)))
    return review(r,'Approval permission changed.');
  if(r.dryRun) return r.status==='QUEUED'?move(r,'SIMULATED'):undefined;
  if(!live()) return review(r,'Live delivery disabled.');
  const keys=await deliveryKeys(organizationId).catch(()=>null);
  if(!keys) return review(r,'Instagram credentials unavailable. Check Instagram settings.');
  provider ??= metaFor(keys.accountId,keys.token);
  if(r.target!==keys.accountId) return review(r,'Live delivery disabled or account changed.');
  if(!process.env.JWT_SECRET || organizationId==='org-growthpilot-demo-01')
    return review(r,'Live publishing requires an isolated workspace and configured authentication.');
  const age=Date.now()-r.updatedAt.getTime();
  if(r.status==='CREATING') return age>90000?review(r,'Container creation interrupted. Check Instagram.'):undefined;
  if(r.status==='PUBLISHING') return age>90000?reconcile(r,provider):undefined;
  if(r.status==='CONFIRMING'){
    try {
      const done=await move(r,'PUBLISHED',{permalink:await provider.permalink(r.providerMediaId!)});
      if(done&&r.mode==='AUTO')await rm(media(r),{force:true}).catch(()=>{});
      return done;
    }
    catch {return review(r,'Media ID recorded. Verify the permalink manually.');}
  }
  if(Date.now()-r.scheduledAt.getTime()>15*60000) return review(r,'Delivery window expired.');
  if(r.mode==='AUTO'&&!await authorized(r))return review(r,'Automation authorization changed.');
  if(r.status==='QUEUED'){
    // Recover private media before the short container claim, then re-check the revision.
    try {
      if(r.mode==='AUTO'){
        if(!keys.accountId||!keys.token)return review(r,'Instagram credentials missing.');
        const check=await testInstagram({accountId:keys.accountId,token:keys.token});
        if(check.account!=='connected'||check.permission!=='granted'||check.limit!=='available')
          return review(r,'Automatic slot skipped. Check Instagram permission and quota.');
        // Generated clips are reproducible from their private text. Rebuild on the bounded render queue.
        if(!await access(media(r)).then(()=>true,()=>false))return move(r,'RENDERING');
      } else await restore(r,media(r),'preview');
    }
    catch {return review(r,'Approved media unavailable. Check private storage.');}
    if(Date.now()-r.scheduledAt.getTime()>15*60000) return review(r,'Delivery window expired.');
    const claimed=await move(r,'CREATING');
    if(!claimed) return;
    try {
      const containerId=await provider.create(fetchUrl(claimed),claimed);
      return await move(claimed,'WAITING',{containerId});
    } catch {return review(claimed,'Unable to confirm container creation. Check Instagram.');}
  }
  if(!r.containerId) return review(r,'Missing container ID.');
  let state:string;
  try {state=await provider.status(r.containerId);} catch {return;}
  if(state==='IN_PROGRESS') return;
  if(state!=='FINISHED') return review(r,'Container not ready for publication. Check Instagram.');
  // Commit intent before the irreversible request. A restart can only reconcile this state.
  const claimed=await move(r,'PUBLISHING');
  if(!claimed) return;
  try {
    const providerMediaId=await provider.publish(r.containerId);
    return await move(claimed,'CONFIRMING',{providerMediaId});
  } catch {return reconcile(claimed,provider);}
}

export function reelWorkers():Worker[] {
  const organizationId=process.env.REEL_ORG_ID;
  if(!organizationId) return [];
  let nextPlan=0;
  return ['render','delivery'].map(type=>{
    const name='reel-'+type;
    const connection=createWorkerConnection();
    const queue=new Queue(name,{connection});
    const worker=new Worker(name,async job=>{
      if(job.data.organizationId!==organizationId) return;
      if(type==='render'){
        if(Date.now()>=nextPlan){
          nextPlan=Date.now()+30000;
          await plan(organizationId).catch(()=>console.error('Reel automation planning failed'));
        }
        await prisma.reel.updateMany({where:{organizationId,status:'PROCESSING',updatedAt:{lt:new Date(Date.now()-240000)}},
          data:{status:'FAILED',error:'Rendering interrupted. Create a new draft.'}});
        const row=await prisma.reel.findFirst({where:{organizationId,status:'RENDERING'},orderBy:{createdAt:'asc'}});
        if(row) await render(row);
      } else {
        const rows=await prisma.reel.findMany({where:{organizationId,status:{in:['QUEUED','WAITING','CREATING','PUBLISHING','CONFIRMING']},
          scheduledAt:{lte:new Date()}},orderBy:{scheduledAt:'asc'},take:25});
        for(const row of rows) await deliver(row);
      }
    },{connection,concurrency:1});
    void queue.upsertJobScheduler(name,{every:5000},{name,data:{organizationId},opts:{removeOnComplete:5,removeOnFail:20}})
      .catch(()=>console.error('Reel scheduler startup failed:',name));
    worker.once('closed',()=>{void queue.close().finally(()=>connection.disconnect());});
    return worker;
  });
}
