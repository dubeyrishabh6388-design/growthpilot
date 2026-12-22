// Dedicated, pre-provisioned Supabase project. No schema changes on web restarts.
const { PrismaClient } = require('@prisma/client');
const db = new PrismaClient();
const org = process.env.REEL_ORG_ID;
const id = process.env.REEL_OWNER_ID;
async function init() {
  if(new URL(process.env.DATABASE_URL).searchParams.get('schema')!=='growthpilot')
    throw Error('Private schema required');
  const password=process.env.GP_OWNER_PASSWORD;
  if(password.length<24 || Buffer.byteLength(password)>72) throw Error('Invalid bootstrap secret');
  if(await db.membership.findFirst({where:{organizationId:org,userId:id}})) return;
  const passwordHash=await require('bcryptjs').hash(password,12);
  await db.organization.create({data:{
    id:org,slug:org,name:'Trycorane',timezone:'Asia/Kolkata',
    memberships:{create:{role:'ORG_ADMIN',user:{create:{
      id,email:'owner@trycorane.invalid',name:'Trycorane Owner',passwordHash
    }}}}
  }});
}
init().catch(()=>{console.error('Private workspace setup failed');process.exitCode=1;})
  .finally(()=>db.$disconnect());
