// BR-010, FR-SOC-01, RULE-01/04/05. Separate from legacy OAuth publishing targets.
import { z } from 'zod';
import { prisma } from '../../config/database.js';
import { CryptoVault } from '../../services/crypto-vault.js';

export const credentials = z.object({
  accountId: z.string().trim().regex(/^[1-9]\d{4,24}$/),
  token: z.string().trim().regex(/^[!-~]{20,4096}$/),
}).strict();
export type InstagramKeys = z.infer<typeof credentials>;
export function isOwner(org:string,user:string,role:string) {
  return !!org && !!user && org===process.env.REEL_ORG_ID &&
    user===process.env.REEL_OWNER_ID && role==='ORG_ADMIN';
}
function key(organizationId:string) {
  if(!organizationId || organizationId!==process.env.REEL_ORG_ID) throw Error('Wrong workspace');
  return {organizationId,platform:'REEL_VAULT',externalAccountId:'trycorane'};
}
const statusSchema=z.object({
  account:z.enum(['connected','mismatch','invalid','denied','unavailable']),
  permission:z.enum(['granted','missing','unknown','unchecked']),
  limit:z.enum(['available','exhausted','readable','unknown']),
  checkedAt:z.string().datetime()
});

export async function savedAccount(org:string) {
  const account=await prisma.socialAccount.findUnique({
    where:{organizationId_platform_externalAccountId:key(org)},select:{credentials:true,updatedAt:true,capabilities:true}
  });
  if(!account) return null;
  const c=account.credentials;
  if(!c) throw Error('Missing credential');
  const value=JSON.parse(CryptoVault.decrypt(c.encryptedAccessToken,c.iv,c.tag,c.keyVersion));
  if(value.organizationId!==org) throw Error('Wrong workspace');
  const check=statusSchema.safeParse(account.capabilities);
  return {keys:credentials.parse(value.keys),updatedAt:account.updatedAt,lastCheck:check.success?check.data:null};
}
export async function savedKeys(org:string) {
  return (await savedAccount(org))?.keys ?? null;
}
export async function rememberCheck(org:string,updatedAt:Date,result:z.infer<typeof statusSchema>) {
  // Do not attach an earlier token's result after a replacement or concurrent test.
  const change=await prisma.socialAccount.updateMany({
    where:{...key(org),updatedAt},data:{capabilities:statusSchema.parse(result)}
  });
  return change.count===1;
}
export async function saveKeys(org:string,userId:string,keys:InstagramKeys) {
  const identity=key(org);
  const {encrypted,...params}=CryptoVault.encrypt(JSON.stringify({organizationId:org,keys}));
  const data={encryptedAccessToken:encrypted,...params};
  await prisma.$transaction(async tx=>{
    const row=await tx.socialAccount.upsert({
      where:{organizationId_platform_externalAccountId:identity},
      create:{...identity,connectedById:userId,status:'VAULT_ONLY',displayName:'Reel Studio',credentials:{create:data}},
      update:{capabilities:{},credentials:{upsert:{create:data,update:data}}},
      select:{id:true}
    });
    await tx.auditLog.create({data:{organizationId:org,actorId:userId,entityType:'REEL',entityId:row.id,action:'REEL_INSTAGRAM_CREDENTIAL_SAVED'}});
  });
}
export async function deliveryKeys(org:string) {
  const stored=await savedKeys(org);
  return stored ?? {accountId:process.env.REEL_IG_ID,token:process.env.REEL_META_TOKEN?.trim()};
}
