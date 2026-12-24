import { testInstagram } from './connection.js';
import { publishedVideo } from './published-video.js';
import { resolve } from 'node:path';
import { automationStatus, setAutomation, supported } from './automation.js';
import { findTrycorane, lookupErrors, lookupInput } from './discovery.js';
import { credentials, deliveryKeys, isOwner, savedAccount, rememberCheck, saveKeys } from './instagram.js';
import { CryptoVault } from '../../services/crypto-vault.js';
import { Router, Request, Response, RequestHandler } from 'express';
import { randomUUID } from 'node:crypto';
import { persist, restore } from './storage.js';
import { mkdir, rm } from 'node:fs/promises';
import { createWriteStream } from 'node:fs';
import { pipeline } from 'node:stream/promises';
import busboy from 'busboy';
import { z } from 'zod';
import { prisma } from '../../config/database.js';
import { authMiddleware } from '../../common/middleware/auth.js';
import { canSign, directory, editors, live, media, reviewers, role, source, validLink } from './policy.js';

const future = z.string().datetime({offset:true}).transform(s=>new Date(s)).refine(t=>t.getTime()>Date.now());
const text = (max:number)=>z.string().trim().max(max).default('');
const form = z.object({mode:z.enum(['TEMPLATE','IMPORT']),hook:text(48),message:text(100),cta:text(36),
  caption:text(2200),scheduledAt:future}).strict();

async function upload(req:Request,id:string) {
  await mkdir(directory(),{recursive:true,mode:0o700});
  const fields:Record<string,string> = Object.create(null);
  if (!req.is('multipart/form-data')) throw Error('Expected multipart form');
  const parser = busboy({headers:req.headers,limits:{files:1,fields:6,fileSize:64*1024*1024+1,fieldSize:10000}});
  let invalid = false, mime = '';
  let write:Promise<void>|undefined;
  const reject = ()=>{ invalid = true; };
  parser.on('filesLimit',reject).on('fieldsLimit',reject);
  parser.on('field',(name,value,info)=>{
    if(info.valueTruncated || name in fields) reject();
    fields[name]=value;
  });
  parser.on('file',(name,file,info)=>{
    mime=info.mimeType;
    if(name!=='file'||!['image/jpeg','image/png','video/mp4'].includes(mime)){
      reject(); file.resume(); return;
    }
    let bytes=0;
    file.on('limit',reject).on('data',chunk=>{
      bytes+=chunk.length;
      if(bytes>(mime==='video/mp4'?64:10)*1024*1024) reject();
    });
    write=pipeline(file,createWriteStream(source(id),{flags:'wx',mode:0o600})).catch(reject);
  });
  try { await pipeline(req,parser); } finally { await write; }
  const data=form.parse(fields);
  if(invalid || !data.caption || (data.mode==='IMPORT' ? !mime :
     (!data.hook || !data.message || !data.cta || mime==='video/mp4'))) throw Error('Invalid media');
  return {...data,mime,kind:data.mode==='TEMPLATE'||mime==='video/mp4'?'VIDEO':'PHOTO'};
}
const wrap=(fn:(req:Request,res:Response)=>Promise<unknown>):RequestHandler=>(req,res)=>{
  fn(req,res).catch(()=>{if(!res.headersSent) res.status(500).json({error:'Reel Studio unavailable.'});});
};
const deny=(res:Response)=>res.status(403).json({error:'Reel Studio requires an authorized Trycorane workspace role.'});
const conflict=(res:Response)=>res.status(409).json({error:'Revision, schedule or status changed. Review the latest draft.'});
export const delivery=wrap(async(req,res)=>{
  const organizationId=process.env.REEL_ORG_ID;
  if(!organizationId) return res.sendStatus(404);
  const row=await prisma.reel.findFirst({where:{organizationId,id:String(req.params.id)}});
  if(!row || !validLink(row,String(req.query.until),String(req.query.sig))) return res.sendStatus(404);
  if(row.mode!=='AUTO') await restore(row,media(row),'preview');
  res.set('Cache-Control','private, no-store').sendFile(media(row));
});

export const reels=Router();
reels.use(authMiddleware);
reels.use((req,res,next)=>{
  const {organizationId,userId}=req.user!;
  role(organizationId,userId).then(access=>{
    if(!editors.includes(access)&&!reviewers.includes(access)) return deny(res);
    res.locals.access=access;
    res.set('Cache-Control','private, no-store');
    next();
  }).catch(()=>deny(res));
});
reels.route('/instagram')
  .all((req,res,next)=>{
    const {organizationId,userId}=req.user!;
    if(!isOwner(organizationId,userId,res.locals.access)) return deny(res);
    next();
  })
  .get(wrap(async(req,res)=>{
    const stored=await savedAccount(req.user!.organizationId);
    res.json({accountId:stored?.keys.accountId ?? null,lastCheck:stored?.lastCheck ?? null,dryRun:!live(),available:CryptoVault.isConfigured()});
  }))
  .post(wrap(async(req,res)=>{
    if(req.body?.test===true){
      if(!z.object({test:z.literal(true)}).strict().safeParse(req.body).success)
        return res.status(400).json({error:'Use the saved credential only.'});
      const stored=await savedAccount(req.user!.organizationId);
      if(!stored) return res.status(409).json({error:'Save a token before testing.'});
      const result=await testInstagram(stored.keys);
      if(!await rememberCheck(req.user!.organizationId,stored.updatedAt,result))
        return res.status(409).json({error:'Settings changed. Refresh and test again.'});
      return res.json(result);
    }
    if(live()) return res.status(409).json({error:'Switch to dry run before changing credentials.'});
    if(req.body?.lookup===true){
      const input=lookupInput.safeParse(req.body);
      if(!input.success) return res.status(400).json({error:'Check the token format.'});
      const match=await findTrycorane(input.data.token);
      if(typeof match==='string') return res.status(422).json({error:lookupErrors[match]});
      return res.json(match);
    }
    const input=credentials.safeParse(req.body);
    if(!input.success) return res.status(400).json({error:'Enter a numeric Instagram account ID and a valid token format.'});
    const {organizationId,userId}=req.user!;
    await saveKeys(organizationId,userId,input.data);
    res.json({accountId:input.data.accountId,dryRun:true,available:true});
  }));
reels.post('/automation',wrap(async(req,res)=>{
  const {organizationId,userId}=req.user!;
  if(!isOwner(organizationId,userId,res.locals.access)||!supported(organizationId))return deny(res);
  const input=z.object({enabled:z.boolean()}).strict().safeParse(req.body);
  if(!input.success)return res.status(400).json({error:'Choose start or pause.'});
  if(!await setAutomation(organizationId,userId,input.data.enabled))
    return res.status(409).json({error:'Check live mode, Instagram permission and publishing quota.'});
  res.json(await automationStatus(organizationId));
}));
reels.get('/',wrap(async(req,res)=>{
  const {organizationId,userId}=req.user!;
  // Bound the half-hourly history payload without hiding pending work or manual posts.
  const items=await prisma.reel.findMany({where:{organizationId,OR:[{mode:{not:'AUTO'}},
    {scheduledAt:{gte:new Date(Date.now()-7*86400000)}},{status:{in:['RENDERING','PROCESSING','QUEUED','CREATING','WAITING','PUBLISHING','CONFIRMING']}}]},orderBy:{updatedAt:'desc'},
    select:{id:true,mode:true,authorId:true,status:true,revision:true,scheduledAt:true,caption:true,kind:true,error:true,permalink:true,dryRun:true}});
  const automation=supported(organizationId)&&isOwner(organizationId,userId,res.locals.access)?await automationStatus(organizationId):null;
  res.json({items,automation,userId,dryRun:!live(),canApprove:reviewers.includes(res.locals.access),
    canCreate:editors.includes(res.locals.access),ownerId:res.locals.access==='ORG_ADMIN'?process.env.REEL_OWNER_ID:null});
}));
reels.post('/',wrap(async(req,res)=>{
  if(!editors.includes(res.locals.access)) return deny(res);
  const {organizationId,userId}=req.user!;
  const id=randomUUID();
  let data;
  try { data=await upload(req,id); }
  catch { await rm(source(id),{force:true}); return res.status(400).json({error:'Check caption, future time, text and media limits.'}); }
  const dryRun=!live();
  const target=dryRun?'@trycorane':(await deliveryKeys(organizationId)).accountId;
  if(!target){await rm(source(id),{force:true});return res.status(503).json({error:'Instagram destination unavailable.'});}
  if(data.mime) {
    try { await persist({organizationId,id},source(id),'source'); }
    catch {await rm(source(id),{force:true});return res.status(503).json({error:'Private media storage unavailable.'});}
  }
  await prisma.$transaction([
    prisma.reel.create({data:{...data,id,organizationId,authorId:userId,target,dryRun,deliveryKey:randomUUID()}}),
    prisma.auditLog.create({data:{organizationId,actorId:userId,entityType:'REEL',entityId:id,action:'REEL_CREATED'}})
  ]).catch(async err=>{await rm(source(id),{force:true});throw err;});
  res.status(202).json({id});
}));
// BR-010 FR-SOC-01 RULE-01/04/05. Owner-only drafts, isolated from delivery and the approval queue.
const reviewCodes=new Set(["property","checkout","lunch","wedding","coaching","hotel","paint","sofa","garage","chairs","ads","flowers"]);
reels.get('/review/:code',wrap(async(req,res)=>{
  const {organizationId,userId}=req.user!;
  if(!supported(organizationId)||!isOwner(organizationId,userId,res.locals.access)) return deny(res);
  const code=String(req.params.code);
  if(!reviewCodes.has(code)) return res.sendStatus(404);
  res.sendFile(resolve('reel-review',code+'.mp4'),{cacheControl:false},err=>{
    if(err && !res.headersSent) res.sendStatus(404);
  });
}));
reels.get('/:id/media',wrap(async(req,res)=>{
  const row=await prisma.reel.findFirst({where:{organizationId:req.user!.organizationId,id:String(req.params.id)}});
  if(!row || ['RENDERING','PROCESSING','FAILED'].includes(row.status)) return res.sendStatus(404);
  if(row.mode==='AUTO' && row.status==='PUBLISHED'){
    if(!isOwner(row.organizationId,req.user!.userId,res.locals.access)) return deny(res);
    if(!live() || row.dryRun || row.kind!=='VIDEO') return res.sendStatus(409);
    const stored=await savedAccount(row.organizationId);
    if(!stored || stored.keys.accountId!==row.target) return res.sendStatus(409);
    const video=await publishedVideo(row,stored.keys).catch(()=>null);
    if(!video) return res.sendStatus(502);
    return res.set('X-Reel-Source','instagram').type('video/mp4').send(video);
  }
  if(row.mode!=='AUTO') await restore(row,media(row),'preview');
  res.sendFile(media(row));
}));
reels.post('/:id/:action',wrap(async(req,res)=>{
  const {organizationId,userId}=req.user!;
  const id=String(req.params.id),action=String(req.params.action);
  const row=await prisma.reel.findFirst({where:{organizationId,id}});
  if(!row) return res.status(404).json({error:'Reel not found.'});
  if(!['approve','cancel','reschedule'].includes(action)) return res.sendStatus(404);
  const approve=action==='approve',cancel=action==='cancel';
  if(row.mode==='AUTO'&&!cancel)return conflict(res);
  if(approve?!canSign(row,userId,res.locals.access):!editors.includes(res.locals.access)) return deny(res);
  if(row.revision!==req.body?.revision || !(approve?['READY']:cancel?
    ['RENDERING','PROCESSING','READY','QUEUED']:['READY','QUEUED']).includes(row.status)) return conflict(res);
  const slot=future.safeParse(approve?row.scheduledAt.toISOString():req.body.scheduledAt);
  if(!cancel && (!slot.success || (!row.dryRun && !live()))) return conflict(res);
  const changed=await prisma.$transaction(async tx=>{
    const result=await tx.reel.updateMany({where:{organizationId,id,status:row.status,deliveryKey:row.deliveryKey,revision:row.revision},
      data:approve?{status:'QUEUED',approvedRevision:row.revision,approvedBy:userId}:
      {status:cancel?'CANCELLED':'READY',scheduledAt:cancel?undefined:slot.data,approvedRevision:null,approvedBy:null,
        revision:{increment:1},deliveryKey:randomUUID()}});
    if(!result.count) return false;
    await tx.auditLog.create({data:{organizationId,actorId:userId,entityType:'REEL',entityId:id,
      action:approve&&row.authorId===userId?'REEL_OWNER_APPROVAL':'REEL_'+action.toUpperCase(),
      metadata:{revision:row.revision,scheduledAt:(slot.data||row.scheduledAt).toISOString(),dryRun:row.dryRun}}});
    return true;
  });
  if(!changed) return conflict(res);
  res.json({id});
}));
