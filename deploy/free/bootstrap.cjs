// Provision only an empty private schema in the dedicated free project.
const { PrismaClient } = require('@prisma/client');
const db = new PrismaClient();
const org = process.env.REEL_ORG_ID;
const id = process.env.REEL_OWNER_ID;
async function init() {
  if(new URL(process.env.DATABASE_URL).searchParams.get('schema')!=='growthpilot')
    throw Error('Private schema required');
  const [schema]=await db.$queryRawUnsafe("SELECT to_regnamespace('growthpilot') IS NOT NULL AS present");
  if(!schema.present){
    await db.$disconnect();
    require('node:child_process').execFileSync('./node_modules/.bin/prisma',
      ['db','push','--skip-generate'],{stdio:'inherit'});
  }
  await db.$executeRawUnsafe('REVOKE ALL ON SCHEMA growthpilot FROM anon, authenticated, PUBLIC');
  await db.$executeRawUnsafe('CREATE EXTENSION IF NOT EXISTS pg_cron');
  const [scheduler]=await db.$queryRawUnsafe("SELECT EXISTS(SELECT 1 FROM cron.job WHERE jobname='growthpilot-dry-run' AND active) AS running");
  if(!scheduler.running){
    const fs=require('node:fs');
    const fn=fs.readFileSync('simulations.sql','utf8');
    const boundary=fn.indexOf('REVOKE ALL');
    if(boundary<0)throw Error('Invalid simulation function');
    await db.$transaction(async tx=>{
      await tx.$executeRawUnsafe(fn.slice(0,boundary));
      await tx.$executeRawUnsafe(fn.slice(boundary));
      await tx.$queryRawUnsafe(fs.readFileSync('schedule.sql','utf8'));
    });
  }
  console.log('GrowthPilot private schema and dry-run scheduler ready');
  const password=process.env.GP_OWNER_PASSWORD;
  const email=(process.env.GP_OWNER_EMAIL||'owner@trycorane.invalid').trim().toLowerCase();
  if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || password.length<8 || Buffer.byteLength(password)>72)
    throw Error('Invalid owner configuration');
  const owner=await db.membership.findFirst({where:{organizationId:org,userId:id,role:'ORG_ADMIN',status:'ACTIVE'},include:{user:true}});
  if(owner){
    const bcrypt=require('bcryptjs');
    const changed=owner.user.email!==email || !await bcrypt.compare(password,owner.user.passwordHash);
    if(changed){
      const passwordHash=await bcrypt.hash(password,12);
      await db.$transaction(async tx=>{
        await tx.user.update({where:{id,memberships:{some:{organizationId:org}}},data:{email,passwordHash}});
        await tx.refreshToken.updateMany({where:{userId:id,user:{memberships:{some:{organizationId:org}}}},data:{isRevoked:true}});
        await tx.auditLog.create({data:{organizationId:org,actorId:id,entityId:id,entityType:'USER',action:'OWNER_LOGIN_UPDATED'}});
      });
    }
    const count=await db.membership.count({where:{organizationId:org}});
    console.log('GrowthPilot workspace membership count:',count);
    return;
  }
  const passwordHash=await require('bcryptjs').hash(password,12);
  await db.organization.create({data:{
    id:org,slug:org,name:'Trycorane',timezone:'Asia/Kolkata',
    memberships:{create:{role:'ORG_ADMIN',user:{create:{
      id,email,name:'Trycorane Owner',passwordHash
    }}}}
  }});
}
init().catch(err=>{console.error('Private workspace setup failed',err.code,err.meta?.code);process.exitCode=1;})
  .finally(()=>db.$disconnect());
