// BR-010 / FR-SOC-01 / RULE-01,04,05. Explicit owner lookup only.
// No publishing adapter, database writes or provider-supplied pagination URLs.
import { z } from 'zod';
import { credentials } from './instagram.js';

export const lookupInput = credentials.pick({token:true}).extend({lookup:z.literal(true)}).strict();
const pages = z.object({
  data:z.array(z.object({
    instagram_business_account:z.object({
      id:z.string(),username:z.string().optional()
    }).nullish()
  })),
  paging:z.object({
    next:z.string().optional(),cursors:z.object({after:z.string().optional()}).optional()
  }).optional()
});

export async function findTrycorane(token:string) {
  const version=process.env.REEL_GRAPH_VERSION || 'v25.0';
  if(!/^v\d+\.\d+$/.test(version)) return 'unavailable';
  const signal=AbortSignal.timeout(12000);
  let denied=false;
  try {
    for(const edge of ['accounts','assigned_pages']){
      let after:string|undefined;
      for(let count=0;count<5;count++){
        const url=new URL('https://graph.facebook.com/'+version+'/me/'+edge);
        url.searchParams.set('fields','instagram_business_account{id,username}');
        url.searchParams.set('limit','100');
        if(after) url.searchParams.set('after',after);
        const response=await fetch(url,{method:'GET',redirect:'error',signal,
          headers:{Authorization:'Bearer '+token}});
        if(response.status>=500 || response.status===429){
          await response.body?.cancel();
          return 'unavailable';
        }
        const body=await response.json();
        if(!response.ok || body?.error){
          if(body?.error?.code===190 || response.status===401) return 'invalid';
          denied=true;
          break;
        }
        const {data,paging}=pages.parse(body);
        for(const page of data){
          const ig=page.instagram_business_account;
          if(ig?.username?.toLowerCase()==='trycorane' && credentials.shape.accountId.safeParse(ig.id).success)
            return {accountId:ig.id,username:'trycorane'};
        }
        if(!paging?.next) break;
        after=paging.cursors?.after;
        if(!after || count===4) return 'incomplete';
      }
    }
    return denied?'denied':'missing';
  } catch {
    return 'unavailable';
  }
}

export const lookupErrors = {
  invalid:'Meta rejected this token. Check that it is current and paste it again.',
  denied:'Could not read @trycorane. Check the system user’s Page and Instagram access in Meta Business Settings.',
  missing:'No linked @trycorane account found. Check the Facebook Page link and system user assignments.',
  incomplete:'Page lookup was incomplete. Enter the Instagram ID manually.',
  unavailable:'Meta lookup is temporarily unavailable. Please retry later.'
};
