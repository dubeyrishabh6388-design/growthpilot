// BR-010/015 FR-SOC-01 RULE-01/04/05
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes,randomUUID} from 'node:crypto';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {prisma} from '../config/database.js';
import {creative} from '../modules/reels/creative.js';
import {nextSlot,plan,setAutomation,authorized,automationStatus} from '../modules/reels/automation.js';
import {saveKeys} from '../modules/reels/instagram.js';
import {render,deliver} from '../modules/reels/worker.js';
import {media} from '../modules/reels/policy.js';

test('48 half-hour slots across IST midnight, one year of unique scripts and captions',()=>{
  const start=Date.parse('2026-12-22T23:59:59+05:30');
  const scripts=new Set(),captions=new Set();
  for(let i=0;i<17520;i++){
    const slot=nextSlot(start+i*1800000).getTime();
    assert.equal(slot,start+1000+i*1800000);
    const {hook,message,cta,caption}=creative(slot/1800000);
    assert.ok(hook.length<=48&&message.length<=100&&cta.length<=36&&caption.length<=2200);
    assert.match(caption,/#Trycorane/);
    scripts.add([hook,message,cta].join('|'));captions.add(caption);
  }
  assert.equal(scripts.size,17520);assert.equal(captions.size,17520);
});

test('automatic owner grant, concurrency, restart and pause',{skip:process.env.REEL_TEST_DB!=='isolated'||!process.env.DATABASE_URL?.includes('127.0.0.1:55487/gp_test')},async t=>{
  const org='trycorane-vm',owner='trycorane-vm-owner',accountId='17800000000';
  const dir=await mkdtemp(join(tmpdir(),'gp-auto-'));
  Object.assign(process.env,{REEL_DIR:dir,REEL_OWNER_ID:owner,REEL_ORG_ID:org,REEL_LIVE:'false',
    SOCIAL_ENCRYPTION_KEY:randomBytes(32).toString('hex')});
  await prisma.organization.create({data:{id:org,slug:org,name:'Temporary test',memberships:{create:{
    role:'ORG_ADMIN',user:{create:{id:owner,email:randomUUID()+'@example.invalid',name:'Test',passwordHash:'disabled'}}}}}});
  t.after(async()=>{await prisma.organization.delete({where:{id:org}});await prisma.user.delete({where:{id:owner}});
    await prisma.$disconnect();await rm(dir,{recursive:true,force:true});});
  let exhausted=false;
  t.mock.method(globalThis,'fetch',async (url:string,opts:RequestInit)=>{
    assert.equal(opts.method,'GET');
    if(url.includes('permissions'))return Response.json({data:[{permission:'instagram_content_publish',status:'granted'}]});
    if(url.includes('publishing_limit'))return Response.json({data:[{quota_usage:exhausted?10:1,config:{quota_total:10}}]});
    return Response.json({id:accountId,username:'trycorane'});
  });
  await saveKeys(org,owner,{accountId,token:randomBytes(32).toString('hex')});
  assert.equal(await setAutomation(org,owner,true),false);
  process.env.REEL_LIVE='true';
  assert.equal(await setAutomation('other',owner,true),false);
  assert.equal(await setAutomation(org,'other',true),false);
  assert.equal(await setAutomation(org,owner,true),true);
  const now=Date.now()+1800000;
  await Promise.all([plan(org,now),plan(org,now),plan(org,now)]);
  const rows=()=>prisma.reel.findMany({where:{organizationId:org},orderBy:{scheduledAt:'asc'}});
  const [r]=await rows();
  assert.equal((await rows()).length,1);assert.ok(await authorized(r));
  assert.equal(r.mode,'AUTO');assert.equal(r.target,accountId);assert.equal(r.dryRun,false);
  await render(r);
  assert.equal((await rows())[0].status,'QUEUED');
  await rm(media(r));
  await plan(org,now);
  assert.equal((await rows())[0].status,'RENDERING');
  await render((await rows())[0]);
  assert.equal((await rows())[0].status,'QUEUED');
  await plan(org,now+1800000);
  const second=(await rows())[1];
  assert.notEqual(second.caption,r.caption);
  const clock=t.mock.method(Date,'now',()=>r.scheduledAt.getTime()+2000);
  exhausted=true;
  await deliver((await rows())[0]);
  clock.mock.restore();
  assert.equal((await rows())[0].status,'NEEDS_REVIEW');
  assert.match((await rows())[0].error!,/quota/);
  exhausted=false;
  await render(second);
  Object.assign(process.env,{REEL_PUBLIC_ORIGIN:'https://test.invalid',REEL_SIGNING_KEY:randomBytes(32).toString('hex')});
  let sends=0;
  const provider={async create(){return '1'},async status(){return 'FINISHED'},
    async publish(){sends++;return '2'},async permalink(){return 'https://www.instagram.com/reel/test/'}};
  const time=t.mock.method(Date,'now',()=>second.scheduledAt.getTime()+1000);
  for(let n=0;n<4;n++)await deliver(second,provider);
  time.mock.restore();
  assert.equal(sends,1);
  assert.equal((await rows())[1].status,'PUBLISHED');
  await plan(org,now+3600000);
  const third=(await rows())[2];
  assert.ok(await setAutomation(org,owner,false));
  assert.equal((await automationStatus(org)).enabled,false);
  assert.equal((await rows())[2].status,'CANCELLED');
  assert.equal(await authorized(third),false);
  await plan(org,now+5400000);
  assert.equal((await rows()).length,3);
});
