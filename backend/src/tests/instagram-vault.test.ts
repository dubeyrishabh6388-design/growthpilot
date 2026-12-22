import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {prisma} from '../config/database.js';
import {credentials,deliveryKeys,isOwner,saveKeys} from '../modules/reels/instagram.js';
import {metaFor} from '../modules/reels/meta.js';

test('Reel vault restricts access, encrypts replacements and blocks Graph in dry run',async t=>{
  Object.assign(process.env,{REEL_ORG_ID:'test',REEL_OWNER_ID:'owner',REEL_LIVE:'false',
    SOCIAL_ENCRYPTION_KEY:randomBytes(32).toString('hex')});
  assert.ok(isOwner('test','owner','ORG_ADMIN'));
  assert.ok(!isOwner('other','owner','ORG_ADMIN'));
  assert.ok(!isOwner('test','other','ORG_ADMIN'));
  assert.ok(!isOwner('test','owner','ANALYST'));
  const keys={accountId:'17800000000',token:randomBytes(32).toString('hex')};
  assert.ok(!credentials.safeParse({...keys,live:true}).success);
  assert.ok(!credentials.safeParse({...keys,accountId:'@trycorane'}).success);
  assert.ok(!credentials.safeParse({...keys,token:'short'}).success);
  let stored:any, audit:any;
  const tx={socialAccount:{upsert:async (input:any)=>{
    assert.equal(input.where.organizationId_platform_externalAccountId.organizationId,'test');
    stored=stored?input.update.credentials.upsert.update:input.create.credentials.create;
    return {id:'slot'};
  }},auditLog:{create:async (input:any)=>{audit=input}}};
  const transaction=prisma.$transaction, find=prisma.socialAccount.findUnique;
  t.after(()=>{prisma.$transaction=transaction;prisma.socialAccount.findUnique=find});
  Object.assign(prisma,{$transaction:async (fn:any)=>fn(tx)});
  Object.assign(prisma.socialAccount,{findUnique:async ()=>({credentials:stored})});
  for(const token of [keys.token,randomBytes(32).toString('hex')]){
    await saveKeys('test','owner',{...keys,token});
    assert.ok(!JSON.stringify({stored,audit}).includes(token));
    assert.deepEqual(await deliveryKeys('test'),{...keys,token});
  }
  await assert.rejects(deliveryKeys('other'));
  const network=t.mock.method(globalThis,'fetch',async ()=>{throw Error('network')});
  await assert.rejects(metaFor(keys.accountId,keys.token).publish('123'));
  assert.equal(network.mock.callCount(),0);
});
