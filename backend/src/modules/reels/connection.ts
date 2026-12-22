// BR-010 / FR-SOC-01 / RULE-01,04,05. Owner-triggered inspection only.
import { z } from 'zod';
import type { InstagramKeys } from './instagram.js';

const permissions = z.object({
  data:z.array(z.object({permission:z.string(),status:z.string()})),
  paging:z.object({next:z.string().optional()}).optional()
});
const quota = z.object({
  data:z.array(z.object({
    quota_usage:z.number().int().nonnegative(),
    config:z.object({quota_total:z.number().int().positive()}).optional()
  })).nonempty()
});
type Permission = 'granted'|'missing'|'unknown'|'unchecked';
type Account = 'connected'|'mismatch'|'invalid'|'denied'|'unavailable';
type Limit = 'available'|'exhausted'|'readable'|'unknown';

export async function testInstagram({accountId,token}:InstagramKeys) {
  const version=process.env.REEL_GRAPH_VERSION || 'v25.0';
  const signal=AbortSignal.timeout(12000);
  const result=(account:Account,permission:Permission='unchecked',limit:Limit='unknown')=>
    ({account,permission,limit,checkedAt:new Date().toISOString()});
  if(!/^v\d+\.\d+$/.test(version) || !/^\d+$/.test(accountId)) return result('unavailable');

  async function read(path:string) {
    const response=await fetch('https://graph.facebook.com/'+version+'/'+path,{
      method:'GET',headers:{Authorization:'Bearer '+token},redirect:'error',signal,
    });
    const body=await response.json();
    if(!response.ok || body?.error){
      const code=body?.error?.code;
      if(code===190 || response.status===401) throw Error('invalid');
      if(code===10 || code===200 || response.status===403) throw Error('denied');
      throw Error('unavailable');
    }
    return body;
  }

  try {
    const account=await read(accountId+'?fields=id,username');
    if(typeof account?.username!=='string' || typeof account.id!=='string') return result('unavailable');
    if(account.id!==accountId || account.username.toLowerCase()!=='trycorane') return result('mismatch');
  } catch (error) {
    const reason=error instanceof Error ? error.message : '';
    return result(reason==='invalid'||reason==='denied'?reason:'unavailable');
  }

  // A readable quota alone does not prove a publish grant for a system user.
  const [scope,usage]=await Promise.allSettled([
    read('me/permissions?fields=permission,status&limit=100'),
    read(accountId+'/content_publishing_limit?fields=quota_usage,config')
  ]);
  if([scope,usage].some(x=>x.status==='rejected' && x.reason?.message==='invalid')) return result('invalid');
  let permission:Permission='unknown';
  if(scope.status==='fulfilled'){
    const list=permissions.safeParse(scope.value);
    if(list.success){
      const grant=list.data.data.find(s=>s.permission==='instagram_content_publish');
      if(grant?.status==='granted') permission='granted';
      else if(grant?.status==='declined'||grant?.status==='expired'||
        (!grant && !list.data.paging?.next && list.data.data.length>0)) permission='missing';
    }
  }
  let limit:Limit='unknown';
  if(usage.status==='fulfilled'){
    const row=quota.safeParse(usage.value);
    if(row.success){
      const {quota_usage,config}=row.data.data[0];
      limit=!config?'readable':quota_usage>=config.quota_total?'exhausted':'available';
    }
  }
  return result('connected',permission,limit);
}
