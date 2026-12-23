// BR-010, FR-SOC-01, FR-APPR-01, RULE-01/04/05. Run only on an isolated test DB + Redis.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {mkdtemp,rm,readFile} from 'node:fs/promises';
import {media} from '../modules/reels/policy.js';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import express from 'express';
import {prisma} from '../config/database.js';
import {signAccessToken} from '../common/middleware/auth.js';
import {reels,delivery} from '../modules/reels/controller.js';
import {deliver,reelWorkers} from '../modules/reels/worker.js';
import type {Provider} from '../modules/reels/meta.js';

test('Reel Studio workflow',{skip:process.env.REEL_TEST_DB!=='isolated'},async t=>{
  const organizationId=randomUUID(), userId=randomUUID(), viewer=randomUUID();
  const dir=await mkdtemp(join(tmpdir(),'gp-reels-'));
  Object.assign(process.env,{REEL_ORG_ID:organizationId,REEL_DIR:dir,REEL_LIVE:'false',REEL_OWNER_ID:'',
    REEL_IG_ID:'123',REEL_SIGNING_KEY:randomUUID(),REEL_PUBLIC_ORIGIN:'https://example.invalid',REEL_META_TOKEN:''});
  await prisma.organization.create({data:{id:organizationId,name:'Test',slug:organizationId}});
  for(const id of [userId,viewer]){
    await prisma.user.create({data:{id,email:id+'@example.invalid',name:id,passwordHash:'disabled'}});
    await prisma.membership.create({data:{organizationId,userId:id,role:id===viewer?'ANALYST':'ORG_ADMIN'}});
  }
  const app=express().use(express.json()).use('/reels',reels).get('/api/v1/reel-delivery/:id',delivery);
  const server=app.listen(0,'127.0.0.1');
  await new Promise(resolve=>server.once('listening',resolve));
  const base='http://127.0.0.1:'+(server.address() as {port:number}).port;
  const call=(path:string,body?:object,actor=userId,org=organizationId)=>fetch(base+'/reels'+path,{
    method:body?'POST':'GET',headers:{Authorization:'Bearer '+signAccessToken({organizationId:org,userId:actor,
      role:'ORG_ADMIN',email:'',name:''}),...(body instanceof FormData?{}:{'Content-Type':'application/json'})},
    body:body instanceof FormData?body:JSON.stringify(body)});
  const get=(id:string)=>prisma.reel.findFirstOrThrow({where:{organizationId,id}});
  const past=new Date(Date.now()-5000);
  const update=(id:string,data:object)=>prisma.reel.update({where:{id,organizationId},data});
  const workers=reelWorkers();
  t.after(async()=>{
    server.close();
    await Promise.all(workers.map(w=>w.close()));
    await prisma.organization.delete({where:{id:organizationId}});
    await prisma.user.deleteMany({where:{id:{in:[viewer,userId]}}});
    await prisma.$disconnect();
    await rm(dir,{recursive:true,force:true});
  });
  const form=new FormData();
  for(const [k,v] of Object.entries({mode:'TEMPLATE',hook:'Hello',message:'Trycorane',cta:'Discover',caption:'Test',
    scheduledAt:'2099-01-01T00:15:00+05:30'})) form.set(k,v);
  const result=await call('',form);
  assert.equal(result.status,202);
  const {id}=await result.json() as {id:string};
  await t.test('IST rollover, tenant and database role override token claims',async()=>{
    assert.equal((await get(id)).scheduledAt.toISOString(),'2098-12-31T18:45:00.000Z');
    assert.equal((await call('/'+id+'/media',undefined,userId,randomUUID())).status,403);
    assert.equal((await call('',undefined,viewer)).status,403);
  });
  await t.test('BullMQ render, private preview and logged owner approval',async()=>{
    for(let i=0;i<160 && ['RENDERING','PROCESSING'].includes((await get(id)).status);i++)
      await new Promise(resolve=>setTimeout(resolve,1000));
    assert.equal((await get(id)).status,'READY');
    const preview=await call('/'+id+'/media');
    assert.equal(preview.headers.get('content-type'),'video/mp4');
    await preview.arrayBuffer();
    assert.equal((await call('/'+id+'/approve',{revision:1})).status,403);
    process.env.REEL_OWNER_ID=userId;
    assert.equal((await call('/'+id+'/approve',{revision:1})).status,200);
    assert.ok(await prisma.auditLog.findFirst({where:{organizationId,entityId:id,action:'REEL_OWNER_APPROVAL'}}));
  });
  await Promise.all(workers.splice(0).map(w=>w.close()));
  await t.test('reschedule requires new approval, stale and cancelled work ignored',async()=>{
    const old=await get(id);
    assert.equal((await call('/'+id+'/reschedule',{revision:1,scheduledAt:'2099-01-02T00:00:00Z'})).status,200);
    assert.equal((await get(id)).approvedRevision,null);
    assert.equal((await call('/'+id+'/approve',{revision:1})).status,409);
    assert.equal((await call('/'+id+'/approve',{revision:2})).status,200);
    const newer=await get(id);
    await update(id,{scheduledAt:past});
    await deliver(old);
    assert.equal((await get(id)).status,'QUEUED');
    assert.equal((await call('/'+id+'/cancel',{revision:2})).status,200);
    await deliver(newer);
    assert.equal((await get(id)).status,'CANCELLED');
  });
  await t.test('dry run makes zero external requests even on duplicate delivery',async()=>{
    const row=await update(id,{status:'QUEUED',approvedRevision:3,approvedBy:userId});
    const spy=t.mock.method(globalThis,'fetch',()=>{throw Error('external');});
    try {
      await Promise.all([deliver(row),deliver(row)]);
      assert.equal(spy.mock.callCount(),0);
      assert.equal((await get(id)).status,'SIMULATED');
      assert.equal((await get(id)).permalink,null);
    }finally{spy.mock.restore();}
  });
  await t.test('BullMQ restart picks up a due approved row from PostgreSQL',async()=>{
    await update(id,{status:'QUEUED'});
    workers.push(...reelWorkers());
    for(let i=0;i<20 && (await get(id)).status==='QUEUED';i++)
      await new Promise(resolve=>setTimeout(resolve,1000));
    await Promise.all(workers.splice(0).map(w=>w.close()));
    assert.equal((await get(id)).status,'SIMULATED');
  });
  // Live branch is exercised with a memory-only provider inside this test process.
  process.env.JWT_SECRET=randomUUID();
  process.env.REEL_LIVE='true';
  await t.test('existing simulations stay private when the server goes live',async()=>{
    const row=await update(id,{status:'QUEUED'});
    const spy=t.mock.method(globalThis,'fetch',()=>{throw Error('external');});
    try {
      await deliver(row);
      assert.equal((await get(id)).status,'SIMULATED');
      assert.equal(spy.mock.callCount(),0);
    } finally {spy.mock.restore();}
  });
  await t.test('cold start restores only the approved preview before and during Meta fetch',async st=>{
    const row=await update(id,{dryRun:false,target:'123',status:'QUEUED'});
    const file=media(row), bytes=await readFile(file);
    await rm(file);
    const original=globalThis.fetch;
    process.env.GP_STORAGE_PROJECT='testproject';
    process.env.GP_STORAGE_SECRET='test';
    st.after(()=>{delete process.env.GP_STORAGE_PROJECT;delete process.env.GP_STORAGE_SECRET;});
    st.mock.method(globalThis,'fetch',async (url:string,opts?:RequestInit)=>{
      if(url.startsWith(base+'/')) return original(url,opts);
      const prefix='https://testproject.supabase.co/storage/v1/object/gp-private/'+organizationId+'/'+id+'/preview-';
      assert.ok(url.startsWith(prefix));
      const part=url.slice(prefix.length);
      return new Response(part==='size'?String(bytes.length):new Uint8Array(bytes.subarray(Number(part),Number(part)+4194304)));
    });
    const unexpected=async()=>{throw Error('unexpected provider action');};
    await deliver(row,{status:unexpected,publish:unexpected,permalink:unexpected,async create(url){
      assert.deepEqual(await readFile(file),bytes);
      await rm(file);
      const res=await fetch(url.replace('https://example.invalid',base));
      assert.deepEqual(Buffer.from(await res.arrayBuffer()),bytes);
      return '42';
    }});
    assert.equal((await get(id)).status,'WAITING');
  });
  for(const timeout of [false,true]) await t.test(timeout?'ambiguous timeout never republishes':'restart and duplicate jobs reuse container',async()=>{
    let creates=0,publishes=0,checks=0;
    const provider:Provider={
      async create(url){
        const scoped=url.replace('https://example.invalid',base);
        const res=await fetch(scoped);
        assert.equal(res.status,200); await res.arrayBuffer();
        assert.equal((await fetch(scoped+'x')).status,404);
        creates++;return '42';
      },
      async status(c){assert.equal(c,'42');checks++;return 'FINISHED';},
      async publish(){publishes++;if(timeout) throw Error('timeout');return '43';},
      async permalink(){return 'https://www.instagram.com/reel/test/';}
    };
    const row=await update(id,{dryRun:false,target:'123',status:'QUEUED',containerId:null,permalink:null,providerMediaId:null});
    await Promise.all([deliver(row,provider),deliver(row,provider)]);
    assert.equal((await get(id)).containerId,'42');
    await Promise.all([deliver(await get(id),provider),deliver(await get(id),provider)]);
    await deliver(row,provider);
    await deliver(row,provider);
    const final=await get(id);
    assert.equal(final.status,timeout?'NEEDS_REVIEW':'PUBLISHED');
    assert.equal(creates,1); assert.equal(publishes,1);
    assert.ok(checks>=(timeout?2:1));
    assert.equal(final.permalink,timeout?null:'https://www.instagram.com/reel/test/');
  });
});
