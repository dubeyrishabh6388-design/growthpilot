// BR-010/015 FR-SOC-01 RULE-01/04/05. Standing owner authorization, scoped to one account.
import { createHash } from 'node:crypto';
import { access } from 'node:fs/promises';
import type { Prisma, Reel } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../../config/database.js';
import { campaign } from './campaign.js';
import { live, media, role } from './policy.js';
import { savedKeys } from './instagram.js';
import { testInstagram } from './connection.js';

const interval=1800000;
export const nextSlot=(ms:number)=>new Date((Math.floor(ms/interval)+1)*interval);
const event={entityType:'REEL_AUTOMATION',entityId:'trycorane',action:'REEL_AUTOMATION_SET',outcome:'SUCCESS'};
const grant=z.object({enabled:z.literal(true),accountId:z.string().regex(/^\d+$/),minutes:z.literal(30),version:z.literal(1)});
export function supported(org:string){
  return org==='trycorane-vm' && process.env.REEL_ORG_ID===org && process.env.REEL_OWNER_ID==='trycorane-vm-owner';
}
async function latest(organizationId:string,db:Prisma.TransactionClient=prisma){
  if(!supported(organizationId)) return null;
  return db.auditLog.findFirst({where:{organizationId,actorId:process.env.REEL_OWNER_ID,...event},
    orderBy:[{occurredAt:'desc'},{id:'desc'}]});
}
async function policy(org:string,db:Prisma.TransactionClient=prisma){
  const row=await latest(org,db);
  const data=grant.safeParse(row?.metadata);
  if(!row||!data.success) return null;
  return {id:row.id,accountId:data.data.accountId,start:nextSlot(row.occurredAt.getTime()+120000).getTime()};
}
export async function automationStatus(org:string){
  const p=await policy(org);
  return {enabled:!!p,next:p?new Date(Math.max(p.start,nextSlot(Date.now()).getTime())):null};
}
async function lock(db:Prisma.TransactionClient,org:string){
  await db.$queryRaw`SELECT id FROM organizations WHERE id=${org} FOR UPDATE`;
}
export async function setAutomation(organizationId:string,actorId:string,enabled:boolean){
  if(!supported(organizationId)||actorId!==process.env.REEL_OWNER_ID||await role(organizationId,actorId)!=='ORG_ADMIN') return false;
  const keys=enabled?await savedKeys(organizationId):null;
  if(enabled){
    if(!live()||!keys) return false;
    const check=await testInstagram(keys);
    if(check.account!=='connected'||check.permission!=='granted'||check.limit!=='available')return false;
  }
  await prisma.$transaction(async db=>{
    await lock(db,organizationId);
    const prior=await latest(organizationId,db);
    if(enabled && grant.safeParse(prior?.metadata).success) return;
    const occurredAt=new Date(Math.max(Date.now(),(prior?.occurredAt.getTime()??0)+1));
    await db.auditLog.create({data:{organizationId,actorId,...event,occurredAt,
      metadata:{enabled,version:1,minutes:30,accountId:keys?.accountId??null}}});
    if(!enabled) await db.reel.updateMany({where:{organizationId,mode:'AUTO',authorId:actorId,
      status:{in:['RENDERING','PROCESSING','READY','QUEUED','CREATING','WAITING']}},
      data:{status:'CANCELLED',approvedBy:null,approvedRevision:null,revision:{increment:1}}});
  });
  return true;
}
function slotId(org:string,slot:number){
  return 'auto-'+createHash('sha256').update(org+'/'+slot).digest('hex').slice(0,32);
}
export async function authorized(r:Reel){
  if(!live()||r.dryRun||r.mode!=='AUTO'||r.authorId!==process.env.REEL_OWNER_ID||r.approvedBy!==r.authorId||
    r.revision!==1||r.approvedRevision!==1||r.scheduledAt.getTime()%interval!==0)return false;
  const p=await policy(r.organizationId);
  return !!p&&p.start<=r.scheduledAt.getTime()&&r.target===p.accountId&&r.id===slotId(r.organizationId,r.scheduledAt.getTime())&&
    r.deliveryKey===p.id+'/'+r.id;
}
// Workers can overlap during a deploy. A cancelled slot keeps its unique id forever.
export async function plan(organizationId:string,now=Date.now()){
  if(!live()||!supported(organizationId))return;
  const authorId=process.env.REEL_OWNER_ID!;
  const scheduledAt=nextSlot(now),slot=scheduledAt.getTime();
  const id=slotId(organizationId,slot);
  const existing=await prisma.reel.findFirst({where:{organizationId,id}});
  if(existing){
    // A fresh Render instance has no cached video. Rebuild before the slot, never after a claim.
    if(existing.mode==='AUTO' && existing.status==='QUEUED' &&
       !await access(media(existing)).then(()=>true,()=>false) && await authorized(existing)){
      await prisma.reel.updateMany({where:{organizationId,id,status:'QUEUED',deliveryKey:existing.deliveryKey,
        revision:existing.revision,updatedAt:existing.updatedAt},data:{status:'RENDERING'}});
    }
    return;
  }
  const permission=await policy(organizationId);
  if(!permission||slot<permission.start||await role(organizationId,authorId)!=='ORG_ADMIN')return;
  const {copy,code,parts,bed}=campaign(slot/interval);
  await prisma.$transaction(async db=>{
    await lock(db,organizationId);
    const p=await policy(organizationId,db);
    if(!p||p.id!==permission.id||await db.reel.findFirst({where:{organizationId,id},select:{id:true}}))return;
    await db.reel.create({data:{id,organizationId,authorId,scheduledAt,...copy,mode:'AUTO',kind:'VIDEO',
      mime:'',dryRun:false,target:p.accountId,approvedRevision:1,approvedBy:authorId,deliveryKey:p.id+'/'+id}});
    await db.auditLog.create({data:{organizationId,actorId:authorId,entityType:'REEL',entityId:id,
      action:'REEL_AUTOMATION_APPROVED',metadata:{grantId:p.id,revision:1,scheduledAt:scheduledAt.toISOString(),code,parts,bed}}});
  });
}
