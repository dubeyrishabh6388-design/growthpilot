import {test} from 'node:test';
import assert from 'node:assert/strict';
import {findTrycorane,lookupInput} from '../modules/reels/discovery.js';

const token='test-only-mocked-token-123';
const target={instagram_business_account:{id:'178123456789',username:'Trycorane'}};
const match={accountId:'178123456789',username:'trycorane'};
test('Owner lookup uses GET only, follows cursors on the Graph host and returns only Trycorane',async t=>{
  const urls:URL[]=[];
  const replies=[
    {data:[{instagram_business_account:{id:'123456',username:'other'}}],
     paging:{next:'https://example.invalid/ignore',cursors:{after:'cursor'}}},
    {data:[target]}
  ];
  t.mock.method(globalThis,'fetch',async (url:URL,init:RequestInit)=>{
    assert.equal(url.origin,'https://graph.facebook.com');
    assert.equal(url.href.includes(token),false);
    assert.equal(init.method,'GET');
    assert.equal(init.redirect,'error');
    assert.equal(new Headers(init.headers).get('Authorization'),'Bearer '+token);
    urls.push(url);
    return Response.json(replies.shift());
  });
  assert.deepEqual(await findTrycorane(token),match);
  assert.equal(urls.length,2);
  assert.equal(urls[1].searchParams.get('after'),'cursor');
});
test('System user fallback, missing match, rejected token and network errors',async t=>{
  assert.ok(!lookupInput.safeParse({lookup:true,token,live:true}).success);
  const paths:string[]=[];
  const replies=[{data:[]},{data:[target]},...Array.from({length:6},()=>({data:[]})),{error:{code:190,message:token}}];
  t.mock.method(globalThis,'fetch',async (url:URL)=>{
    paths.push(url.pathname);
    if(!replies.length) throw Error(token);
    return Response.json(replies.shift());
  });
  assert.deepEqual(await findTrycorane(token),match);
  assert.ok(paths[1].endsWith('/me/assigned_pages'));
  assert.equal(await findTrycorane(token),'missing');
  assert.equal(await findTrycorane(token),'invalid');
  assert.equal(await findTrycorane(token),'unavailable');
});

import express from 'express';
import {reels} from '../modules/reels/controller.js';
import {prisma} from '../config/database.js';
import {signAccessToken} from '../common/middleware/auth.js';

test('POST lookup requires owner, returns only matching ID and does not save',async t=>{
  Object.assign(process.env,{REEL_ORG_ID:'test',REEL_OWNER_ID:'owner',REEL_LIVE:'false'});
  const server=express().use(express.json()).use('/reels',reels).listen(0,'127.0.0.1');
  await new Promise(resolve=>server.once('listening',resolve));
  const original=prisma.membership.findFirst;
  t.after(()=>{server.close();prisma.membership.findFirst=original});
  Object.assign(prisma.membership,{findFirst:async()=>({role:'ORG_ADMIN'})});
  const local=globalThis.fetch;
  const graph=t.mock.method(globalThis,'fetch',async()=>Response.json({data:[target]}));
  const post=(userId:string)=>local('http://127.0.0.1:'+(server.address() as any).port+'/reels/instagram',{
    method:'POST',headers:{Authorization:'Bearer '+signAccessToken({userId,organizationId:'test',role:'ORG_ADMIN',name:'',email:''}),
    'Content-Type':'application/json'},body:JSON.stringify({token,lookup:true})});
  assert.equal((await post('other')).status,403);
  assert.equal(graph.mock.callCount(),0);
  const response=await post('owner');
  assert.equal(response.status,200);
  assert.deepEqual(await response.json(),match);
  assert.equal(graph.mock.callCount(),1);
});

test('Direct Instagram assignment works when both Page lists are empty',async t=>{
  const paths:string[]=[];
  t.mock.method(globalThis,'fetch',async (url:URL,init:RequestInit)=>{
    paths.push(url.pathname);
    assert.equal(url.origin,'https://graph.facebook.com');
    assert.equal(init.method,'GET');
    assert.equal(init.redirect,'error');
    assert.ok(!url.href.includes(token));
    if(url.pathname.endsWith('/assigned_instagram_accounts')) return Response.json({data:[target.instagram_business_account]});
    if(url.pathname.endsWith('/'+match.accountId)) return Response.json(target.instagram_business_account);
    return Response.json({data:[]});
  });
  assert.deepEqual(await findTrycorane(token),match);
  assert.equal(paths.length,4);
});
test('Business fallback verifies numeric IDs, skips other handles and permission failures',async t=>{
  const paths:string[]=[];
  const replies=[
    {error:{code:200}}, {data:[]}, {data:[{id:'11111',username:'someoneelse'}]},
    {data:[{id:'../../bad'},{id:'22222'}]}, {data:[{id:match.accountId}]},target.instagram_business_account
  ];
  t.mock.method(globalThis,'fetch',async (url:URL)=>{
    paths.push(url.pathname);
    return Response.json(replies.shift());
  });
  assert.deepEqual(await findTrycorane(token),match);
  assert.ok(paths[4].endsWith('/22222/instagram_business_accounts'));
  assert.ok(paths[5].endsWith('/'+match.accountId));
});
test('Connected Page fallback handles ID-only responses and rejects wrong profiles',async t=>{
  let mismatch=true;
  t.mock.method(globalThis,'fetch',async (url:URL)=>{
    if(url.pathname.endsWith('/'+match.accountId)) return Response.json(mismatch?{id:match.accountId,username:'unrelated'}:target.instagram_business_account);
    if(url.searchParams.get('fields')==='connected_instagram_account{id}') return Response.json({data:[{connected_instagram_account:{id:match.accountId}}]});
    return Response.json({data:[]});
  });
  assert.equal(await findTrycorane(token),'other');
  mismatch=false;
  assert.deepEqual(await findTrycorane(token),match);
});
