// BR-010, FR-SOC-01, FR-APPR-01, RULE-01/04/05
import { createHmac, timingSafeEqual } from 'node:crypto';
import path from 'node:path';
import type { Reel } from '@prisma/client';
import { prisma } from '../../config/database.js';

export const directory = () => path.resolve(process.env.REEL_DIR || 'private-reels');
export const source = (id:string) => path.join(directory(), id + '.source');
export const media = (r:Reel) => path.join(directory(), r.id + (r.kind === 'VIDEO' ? '.mp4' : '.jpg'));
export const live = () => process.env.REEL_LIVE === 'true';
export const editors = ['ORG_ADMIN','MARKETING_MANAGER','SOCIAL_MANAGER','PLATFORM_OWNER'];
export const reviewers = ['ORG_ADMIN','MARKETING_MANAGER','APPROVER','PLATFORM_OWNER'];

export async function role(organizationId:string,userId:string) {
  if (!organizationId || !userId || organizationId !== process.env.REEL_ORG_ID) return '';
  const member = await prisma.membership.findFirst({where:{organizationId,userId,status:'ACTIVE',user:{status:'ACTIVE'},organization:{status:'ACTIVE'}}});
  return member?.role || '';
}
export function canSign(r:Reel,userId:string,access:string) {
  return reviewers.includes(access) && (r.authorId !== userId ||
    (access === 'ORG_ADMIN' && process.env.REEL_OWNER_ID === userId && r.organizationId === process.env.REEL_ORG_ID));
}
function signature(r:Reel,until:string) {
  const key = process.env.REEL_SIGNING_KEY;
  if (!key || key.length < 32) throw Error('Missing signing key');
  return createHmac('sha256',key).update(JSON.stringify([r.organizationId,r.id,r.approvedRevision,r.deliveryKey,until])).digest('hex');
}
export function fetchUrl(r:Reel) {
  const origin = new URL(process.env.REEL_PUBLIC_ORIGIN || '');
  if (origin.protocol !== 'https:') throw Error('HTTPS required');
  const until = String(Date.now()+30*60000);
  return origin.origin+'/api/v1/reel-delivery/'+r.id+'?until='+until+'&sig='+signature(r,until);
}
export function validLink(r:Reel,until:string,sig:string) {
  return live() && !r.dryRun && r.revision === r.approvedRevision &&
    ['CREATING','WAITING','PUBLISHING'].includes(r.status) && Number(until)>Date.now() &&
    /^[a-f0-9]{64}$/.test(sig) && timingSafeEqual(Buffer.from(sig),Buffer.from(signature(r,until)));
}
