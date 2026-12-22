// BR-010 / FR-SOC-01 / RULE-01,04,05. Owner-triggered Graph reads only.
import { z } from 'zod';
import { credentials } from './instagram.js';

export const lookupInput = credentials.pick({token:true}).extend({lookup:z.literal(true)}).strict();
const node = z.object({id:z.string(),username:z.string().nullish()});
const page = z.object({
  data:z.array(z.unknown()),
  paging:z.object({next:z.string().optional(),cursors:z.object({after:z.string().optional()}).optional()}).optional()
});
const linked = z.object({instagram_business_account:node.nullish(),connected_instagram_account:node.nullish()});
type Match = {accountId:string;username:string};
type Failure = keyof typeof lookupErrors;

export async function findTrycorane(token:string):Promise<Match|Failure> {
  const version=process.env.REEL_GRAPH_VERSION || 'v25.0';
  if(!/^v\d+\.\d+$/.test(version)) return 'unavailable';
  const signal=AbortSignal.timeout(15000);
  let remaining=20;
  let denied=false, incomplete=false, inaccessible=false, other=false, unavailable=false;
  const checked=new Set<string>();
  const pending=new Set<string>();
  const businesses=new Set<string>();

  async function read(path:string, fields:string, cursor?:string) {
    if(remaining--<=0) throw Error('incomplete');
    const url=new URL('https://graph.facebook.com/'+version+'/'+path);
    url.searchParams.set('fields',fields);
    if(cursor!==undefined) url.searchParams.set('limit','100');
    if(cursor) url.searchParams.set('after',cursor);
    const response=await fetch(url,{method:'GET',redirect:'error',signal,
      headers:{Authorization:'Bearer '+token}});
    if(response.status>=500 || response.status===429){
      await response.body?.cancel();
      throw Error('unavailable');
    }
    const body=await response.json();
    if(response.status===401 || body?.error?.code===190) throw Error('invalid');
    if(!response.ok || body?.error){
      if(response.status===403 || [10,200].includes(body?.error?.code)) denied=true;
      else unavailable=true;
      return null;
    }
    return body;
  }

  function candidate(ig:z.infer<typeof node>|null|undefined,verify:boolean):Match|undefined {
    if(!ig || !credentials.shape.accountId.safeParse(ig.id).success || checked.has(ig.id)) return;
    if(!ig.username){ pending.add(ig.id); return; }
    if(ig.username.toLowerCase()!=='trycorane'){other=true;return;}
    // Business asset IDs can differ from the ID accepted by the publishing API.
    if(verify){pending.add(ig.id);return;}
    return {accountId:ig.id,username:'trycorane'};
  }

  async function verifyPending(){
    for(const id of pending){
      pending.delete(id);
      if(checked.has(id)) continue;
      checked.add(id);
      const profile=node.safeParse(await read(id,'id,username'));
      if(!profile.success || profile.data.id!==id || !profile.data.username){inaccessible=true;continue;}
      if(profile.data.username.toLowerCase()==='trycorane') return {accountId:id,username:'trycorane'};
      other=true;
    }
  }

  async function scan(path:string, fields:string, kind:'page'|'account'|'business') {
    let after='';
    for(let count=0;count<5;count++){
      const response=page.safeParse(await read(path,fields,after));
      if(!response.success) return;
      const {data,paging}=response.data;
      for(const item of data){
        if(kind==='page'){
          const row=linked.safeParse(item);
          if(!row.success) continue;
          const match=candidate(row.data.instagram_business_account,false) ??
            candidate(row.data.connected_instagram_account,true);
          if(match) return match;
        }else{
          const row=node.safeParse(item);
          if(!row.success) continue;
          if(kind==='business'){
            if(/^\d+$/.test(row.data.id)) businesses.add(row.data.id);
          }else candidate(row.data,true);
        }
      }
      const verified=await verifyPending();
      if(verified) return verified;
      if(!paging?.next) return;
      const next=paging.cursors?.after;
      if(!next || next===after){incomplete=true;return;}
      after=next;
    }
    incomplete=true;
  }

  try {
    for(const edge of ['accounts','assigned_pages']){
      const match=await scan('me/'+edge,'instagram_business_account{id,username}','page');
      if(match) return match;
    }
    const assigned=await scan('me/assigned_instagram_accounts','id,username','account');
    if(assigned) return assigned;
    await scan('me/businesses','id','business');
    for(const id of businesses){
      const match=await scan(id+'/instagram_business_accounts','id,username','account');
      if(match) return match;
    }
    for(const edge of ['accounts','assigned_pages']){
      const match=await scan('me/'+edge,'connected_instagram_account{id}','page');
      if(match) return match;
    }
    if(inaccessible) return 'inaccessible';
    if(incomplete) return 'incomplete';
    if(other) return 'other';
    if(denied) return 'denied';
    return unavailable?'unavailable':'missing';
  } catch(err){
    if(err instanceof Error && (err.message==='invalid'||err.message==='incomplete')) return err.message;
    return 'unavailable';
  }
}

export const lookupErrors = {
  invalid:'Meta rejected this token. Check that it is current and paste it again.',
  denied:'Meta limited account access. In Business Settings → Users → System users, check the token owner’s access to @trycorane and its Facebook Page.',
  missing:'Meta returned no Instagram accounts for this token. Check the assigned Instagram account and Facebook Page, or enter the Instagram ID from your earlier publishing request.',
  other:'Instagram accounts were visible, but none matched @trycorane. Check the handle and the system user’s assigned assets.',
  inaccessible:'Meta returned an account ID but could not confirm its username. Check Instagram access and instagram_basic, or enter the known Instagram ID manually.',
  incomplete:'Page lookup was incomplete. Enter the Instagram ID manually.',
  unavailable:'Could not complete the Meta lookup. Retry or use the Instagram ID from your earlier publishing request.'
};
