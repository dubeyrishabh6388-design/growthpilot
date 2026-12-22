// BR-010 / FR-SOC-01 / RULE-01,04,05
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { testInstagram } from '../modules/reels/connection.js';
import { prisma } from '../config/database.js';
import { reels } from '../modules/reels/controller.js';
import { signAccessToken } from '../common/middleware/auth.js';
import { CryptoVault } from '../services/crypto-vault.js';
import { randomBytes } from 'node:crypto';
import express from 'express';

const keys={accountId:'178123456789',token:randomBytes(32).toString('hex')};
const account={id:keys.accountId,username:'Trycorane'};
const granted={data:[{permission:'instagram_content_publish',status:'granted'}]};
const quota={data:[{quota_usage:1,config:{quota_total:10}}]};

test('Connection check distinguishes mismatch, expiry, scope and quota without leaking Graph errors',async t=>{
  const responses:unknown[]=[];
  t.mock.method(globalThis,'fetch',async()=>{
    const next=responses.shift();
    if(!next) throw Error(keys.token);
    return Response.json(next);
  });
  for(const [response,expected] of [
    [{...account,id:'99999'},'mismatch'],[{...account,username:'other'},'mismatch'],
    [{error:{code:190,message:keys.token}},'invalid'],[{error:{code:200}},'denied'],[null,'unavailable']
  ] as const){
    responses.push(response);
    const check=await testInstagram(keys);
    assert.equal(check.account,expected);
    assert.equal(check.permission,'unchecked');
    assert.ok(!JSON.stringify(check).includes(keys.token));
  }
  for(const [scope,permission] of [
    [granted,'granted'],[{data:[{permission:'instagram_content_publish',status:'declined'}]},'missing'],
    [{data:[{permission:'instagram_basic',status:'granted'}]},'missing'],
    [{data:[],paging:{next:'https://example.invalid'}},'unknown'],[{error:{code:100}},'unknown']
  ] as const){
    responses.push(account,scope,quota);
    const check=await testInstagram(keys);
    assert.equal(check.account,'connected');
    assert.equal(check.permission,permission);
    assert.equal(check.limit,'available');
  }
  responses.push(account,granted,{data:[{quota_usage:10,config:{quota_total:10}}]});
  assert.equal((await testInstagram(keys)).limit,'exhausted');
});

test('Owner only, saved credentials only, GET only and no publish calls',async t=>{
  Object.assign(process.env,{REEL_ORG_ID:'test',REEL_OWNER_ID:'owner',REEL_LIVE:'false',
    SOCIAL_ENCRYPTION_KEY:randomBytes(32).toString('hex')});
  const server=express().use(express.json()).use('/reels',reels).listen(0,'127.0.0.1');
  await new Promise(resolve=>server.once('listening',resolve));
  const member=prisma.membership.findFirst, find=prisma.socialAccount.findUnique;
  t.after(()=>{server.close();prisma.membership.findFirst=member;prisma.socialAccount.findUnique=find});
  Object.assign(prisma.membership,{findFirst:async()=>({role:'ORG_ADMIN'})});
  let saved=false;
  let capabilities:unknown={};
  const updatedAt=new Date();
  const update=prisma.socialAccount.updateMany;
  t.after(()=>{prisma.socialAccount.updateMany=update});
  Object.assign(prisma.socialAccount,{updateMany:async({where,data}:any)=>{
    assert.equal(where.organizationId,'test');
    assert.equal(where.updatedAt,updatedAt);
    capabilities=data.capabilities;
    return {count:1};
  }});
  const {encrypted,...params}=CryptoVault.encrypt(JSON.stringify({organizationId:'test',keys}));
  Object.assign(prisma.socialAccount,{findUnique:async()=>saved?{updatedAt,capabilities,credentials:{encryptedAccessToken:encrypted,...params}}:null});
  const local=globalThis.fetch;
  const replies=[account,granted,quota];
  const graph=t.mock.method(globalThis,'fetch',async()=>Response.json(replies.shift()));
  const post=(userId:string,body:object={test:true})=>local('http://127.0.0.1:'+(server.address() as any).port+'/reels/instagram',{
    method:'POST',headers:{Authorization:'Bearer '+signAccessToken({userId,organizationId:'test',role:'ORG_ADMIN',name:'',email:''}),
    'Content-Type':'application/json'},body:JSON.stringify(body)});
  assert.equal((await post('other')).status,403);
  assert.equal((await post('owner',{test:true,token:keys.token})).status,400);
  assert.equal((await post('owner')).status,409);
  assert.equal(graph.mock.callCount(),0);
  saved=true;
  const response=await post('owner');
  assert.equal(response.status,200);
  const body=await response.json();
  assert.equal(body.permission,'granted');
  assert.equal(body.account,'connected');
  assert.ok(!JSON.stringify(body).includes(keys.token));
  const state=await local('http://127.0.0.1:'+(server.address() as any).port+'/reels/instagram',{
    headers:{Authorization:'Bearer '+signAccessToken({userId:'owner',organizationId:'test',role:'ORG_ADMIN',name:'',email:''})}});
  const settings=await state.json();
  assert.deepEqual(settings.lastCheck,body);
  assert.equal(settings.accountId,keys.accountId);
  assert.ok(!JSON.stringify(settings).includes(keys.token));
  assert.equal(graph.mock.callCount(),3);
  for(const call of graph.mock.calls){
    const [url,init]=call.arguments as unknown as [string,RequestInit];
    assert.equal(init.method,'GET');
    assert.equal(init.redirect,'error');
    assert.equal(new URL(url).origin,'https://graph.facebook.com');
    assert.ok(!url.includes(keys.token) && !url.includes('/media'));
  }
});
